using System.Security.Claims;
using MahadevTransport.API.Data;
using MahadevTransport.API.DTOs;
using MahadevTransport.API.Models;
using MahadevTransport.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace MahadevTransport.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly ApplicationDbContext _db;
    private readonly IQrCodeService _qrCodeService;

    public AuthController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        ApplicationDbContext db,
        IQrCodeService qrCodeService)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _db = db;
        _qrCodeService = qrCodeService;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthUserResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var normalizedMobile = CustomerHelpers.NormalizeMobile(request.MobileNumber);
        if (!CustomerHelpers.IsValidMobile(normalizedMobile))
        {
            return BadRequest(new { message = "Please enter a valid 10-digit mobile number." });
        }

        var existingUser = await _db.Users.AsNoTracking()
            .FirstOrDefaultAsync(u => u.PhoneNumber == normalizedMobile || u.UserName == normalizedMobile, ct);
        if (existingUser is not null)
        {
            return Conflict(new { message = "This mobile number is already registered. Please login instead." });
        }

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var user = new ApplicationUser
        {
            UserName = normalizedMobile,
            PhoneNumber = normalizedMobile,
            PhoneNumberConfirmed = true,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            await tx.RollbackAsync(ct);
            return BadRequest(new { message = string.Join(" ", createResult.Errors.Select(e => e.Description)) });
        }

        var roleResult = await _userManager.AddToRoleAsync(user, AppRoles.Customer);
        if (!roleResult.Succeeded)
        {
            await tx.RollbackAsync(ct);
            return BadRequest(new { message = "Failed to assign customer role." });
        }

        var maxCustomerId = await _db.CustomerProfiles.MaxAsync(c => (int?)c.CustomerId, ct) ?? 0;
        var nextCodeNumber = 1001 + maxCustomerId;
        var customerCode = $"MT{nextCodeNumber}";
        while (await _db.CustomerProfiles.AnyAsync(c => c.CustomerCode == customerCode, ct))
        {
            nextCodeNumber++;
            customerCode = $"MT{nextCodeNumber}";
        }

        var (_, tokenHash, encryptedToken) = _qrCodeService.GenerateCustomerQrToken();

        var profile = new CustomerProfile
        {
            UserId = user.Id,
            CustomerCode = customerCode,
            FullName = request.FullName.Trim(),
            BusinessName = string.IsNullOrWhiteSpace(request.BusinessName) ? null : request.BusinessName.Trim(),
            City = request.City.Trim(),
            QRTokenHash = tokenHash,
            EncryptedQRToken = encryptedToken,
            CreatedAt = DateTime.UtcNow
        };
        _db.CustomerProfiles.Add(profile);
        await _db.SaveChangesAsync(ct);

        var card = new LoyaltyCard
        {
            CustomerId = profile.CustomerId,
            CycleNumber = 1,
            StampCount = 0,
            TargetStamps = 10,
            RewardStatus = CardRewardStatuses.InProgress,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
        _db.LoyaltyCards.Add(card);
        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        await _signInManager.SignInAsync(user, isPersistent: true);

        return CreatedAtAction(nameof(Me), new AuthUserResponse
        {
            UserId = user.Id,
            Role = AppRoles.Customer,
            CustomerId = profile.CustomerId,
            CustomerCode = profile.CustomerCode,
            FullName = profile.FullName,
            MobileNumber = user.PhoneNumber,
            UserName = user.UserName
        });
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthUserResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var isAdminPortal = request.Portal.Equals(AppRoles.Admin, StringComparison.OrdinalIgnoreCase);
        var identifier = request.Identifier.Trim();

        ApplicationUser? user;
        if (isAdminPortal)
        {
            user = await _userManager.FindByNameAsync(identifier)
                ?? await _userManager.FindByEmailAsync(identifier);
        }
        else
        {
            var normalizedMobile = CustomerHelpers.NormalizeMobile(identifier);
            if (!CustomerHelpers.IsValidMobile(normalizedMobile))
            {
                return BadRequest(new { message = "Please enter a valid 10-digit mobile number." });
            }

            user = await _db.Users
                .Include(u => u.CustomerProfile)
                .FirstOrDefaultAsync(u => u.PhoneNumber == normalizedMobile || u.UserName == normalizedMobile, ct);
        }

        if (user is null)
        {
            return Unauthorized(new { message = "Invalid credentials." });
        }

        if (!user.IsActive)
        {
            return Unauthorized(new { message = "Your account has been disabled. Please contact Mahadev Transport." });
        }

        var expectedRole = isAdminPortal ? AppRoles.Admin : AppRoles.Customer;
        if (!await _userManager.IsInRoleAsync(user, expectedRole))
        {
            return Unauthorized(new
            {
                message = isAdminPortal
                    ? "This account does not have Admin portal access."
                    : "Please use the Admin Portal login for administrator accounts."
            });
        }

        var signInResult = await _signInManager.PasswordSignInAsync(user, request.Password, isPersistent: true, lockoutOnFailure: true);
        if (signInResult.IsLockedOut)
        {
            return StatusCode(StatusCodes.Status429TooManyRequests, new { message = "Too many failed login attempts. Please try again later." });
        }

        if (!signInResult.Succeeded)
        {
            return Unauthorized(new { message = "Invalid credentials." });
        }

        if (isAdminPortal)
        {
            return Ok(new AuthUserResponse
            {
                UserId = user.Id,
                Role = AppRoles.Admin,
                FullName = user.UserName ?? user.Email ?? "Admin",
                Email = user.Email,
                UserName = user.UserName
            });
        }

        var profile = user.CustomerProfile ?? await _db.CustomerProfiles.AsNoTracking()
            .FirstOrDefaultAsync(c => c.UserId == user.Id, ct);

        return Ok(new AuthUserResponse
        {
            UserId = user.Id,
            Role = AppRoles.Customer,
            CustomerId = profile?.CustomerId,
            CustomerCode = profile?.CustomerCode,
            FullName = profile?.FullName ?? "Customer",
            MobileNumber = user.PhoneNumber,
            UserName = user.UserName
        });
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();
        return Ok(new { message = "Logged out successfully." });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<AuthUserResponse>> Me(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            return Unauthorized();
        }

        var user = await _db.Users
            .Include(u => u.CustomerProfile)
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null || !user.IsActive)
        {
            return Unauthorized();
        }

        var isAdmin = User.IsInRole(AppRoles.Admin);
        return Ok(new AuthUserResponse
        {
            UserId = user.Id,
            Role = isAdmin ? AppRoles.Admin : AppRoles.Customer,
            CustomerId = user.CustomerProfile?.CustomerId,
            CustomerCode = user.CustomerProfile?.CustomerCode,
            FullName = isAdmin
                ? (user.UserName ?? user.Email ?? "Admin")
                : (user.CustomerProfile?.FullName ?? "Customer"),
            MobileNumber = user.PhoneNumber,
            Email = user.Email,
            UserName = user.UserName
        });
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken ct)
    {
        var normalizedMobile = CustomerHelpers.NormalizeMobile(request.MobileNumber);
        if (!CustomerHelpers.IsValidMobile(normalizedMobile))
        {
            return BadRequest(new { message = "Please enter a valid 10-digit mobile number." });
        }

        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.User.PhoneNumber == normalizedMobile, ct);

        if (customer is not null)
        {
            var hasPending = await _db.PasswordResetRequests
                .AnyAsync(p => p.CustomerId == customer.CustomerId && p.Status == "Pending", ct);

            if (!hasPending)
            {
                _db.PasswordResetRequests.Add(new PasswordResetRequest
                {
                    CustomerId = customer.CustomerId,
                    MobileNumber = normalizedMobile,
                    Status = "Pending",
                    RequestedAt = DateTime.UtcNow
                });
                await _db.SaveChangesAsync(ct);
            }
        }

        return Ok(new
        {
            message = "If this mobile number is registered, an admin-assisted password reset request has been submitted. Please contact Mahadev Transport office to set a new password."
        });
    }
}
