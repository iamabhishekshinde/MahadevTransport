using System.Security.Claims;
using MahadevTransport.API.Authorization;
using MahadevTransport.API.Data;
using MahadevTransport.API.DTOs;
using MahadevTransport.API.Models;
using MahadevTransport.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MahadevTransport.API.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = RolePolicies.RequireAdmin)]
public class AdminController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IQrCodeService _qrCodeService;
    private readonly ILoyaltyService _loyaltyService;

    public AdminController(
        ApplicationDbContext db,
        UserManager<ApplicationUser> userManager,
        IQrCodeService qrCodeService,
        ILoyaltyService loyaltyService)
    {
        _db = db;
        _userManager = userManager;
        _qrCodeService = qrCodeService;
        _loyaltyService = loyaltyService;
    }

    private string CurrentAdminId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("Admin identity missing.");

    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardDto>> GetDashboard(CancellationToken ct)
    {
        var totalCustomers = await _db.CustomerProfiles.CountAsync(ct);
        var totalBookings = await _db.Bookings.CountAsync(ct);
        var completedBookings = await _db.Bookings.CountAsync(b => b.BookingStatus == BookingStatuses.Completed, ct);
        var totalStamps = await _db.LoyaltyStamps.CountAsync(ct);
        var availableRewards = await _db.Rewards.CountAsync(r => r.RewardStatus == RewardStatuses.Available, ct);
        var redeemedRewards = await _db.Rewards.CountAsync(r => r.RewardStatus == RewardStatuses.Redeemed, ct);
        var pendingResets = await _db.PasswordResetRequests.CountAsync(p => p.Status == "Pending", ct);

        var recentBookings = (await _db.Bookings
            .Include(b => b.Customer).ThenInclude(c => c.User)
            .Include(b => b.VerifiedByAdmin)
            .Include(b => b.LoyaltyStamp)
            .AsNoTracking()
            .OrderByDescending(b => b.CreatedAt)
            .Take(8)
            .ToListAsync(ct))
            .Select(CustomerHelpers.MapAdminBooking)
            .ToList();

        var recentLogs = await _db.AuditLogs
            .Include(a => a.AdminUser)
            .AsNoTracking()
            .OrderByDescending(a => a.CreatedAt)
            .Take(10)
            .Select(a => new AuditLogDto
            {
                AuditLogId = a.AuditLogId,
                AdminUserName = a.AdminUser != null ? (a.AdminUser.UserName ?? a.AdminUser.Email ?? "Admin") : "System",
                Action = a.Action,
                EntityType = a.EntityType,
                EntityId = a.EntityId,
                Details = a.Details,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(new AdminDashboardDto
        {
            TotalCustomers = totalCustomers,
            TotalBookings = totalBookings,
            CompletedBookings = completedBookings,
            TotalStamps = totalStamps,
            AvailableRewards = availableRewards,
            RedeemedRewards = redeemedRewards,
            PendingPasswordResets = pendingResets,
            RecentBookings = recentBookings,
            RecentAuditLogs = recentLogs
        });
    }

    [HttpGet("customers")]
    public async Task<ActionResult<List<AdminCustomerListItemDto>>> GetCustomers([FromQuery] string? search, CancellationToken ct)
    {
        var query = _db.CustomerProfiles
            .Include(c => c.User)
            .Include(c => c.LoyaltyCards)
            .Include(c => c.Bookings)
            .Include(c => c.Rewards)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(c =>
                c.FullName.Contains(term) ||
                c.CustomerCode.Contains(term) ||
                c.City.Contains(term) ||
                (c.BusinessName != null && c.BusinessName.Contains(term)) ||
                (c.User.PhoneNumber != null && c.User.PhoneNumber.Contains(term)));
        }

        var customers = await query
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync(ct);

        var result = customers.Select(c =>
        {
            var activeCard = c.LoyaltyCards.FirstOrDefault(lc => lc.IsActive)
                ?? c.LoyaltyCards.OrderByDescending(lc => lc.CycleNumber).FirstOrDefault();

            return new AdminCustomerListItemDto
            {
                CustomerId = c.CustomerId,
                CustomerCode = c.CustomerCode,
                FullName = c.FullName,
                BusinessName = c.BusinessName,
                City = c.City,
                MobileNumber = c.User.PhoneNumber ?? string.Empty,
                IsActive = c.User.IsActive,
                CurrentStampCount = activeCard?.StampCount ?? 0,
                TargetStamps = activeCard?.TargetStamps ?? 10,
                CurrentRewardStatus = activeCard?.RewardStatus ?? CardRewardStatuses.InProgress,
                CycleNumber = activeCard?.CycleNumber ?? 1,
                TotalBookings = c.Bookings.Count,
                AvailableRewardsCount = c.Rewards.Count(r => r.RewardStatus == RewardStatuses.Available),
                RedeemedRewardsCount = c.Rewards.Count(r => r.RewardStatus == RewardStatuses.Redeemed),
                CreatedAt = c.CreatedAt
            };
        }).ToList();

        return Ok(result);
    }

    [HttpGet("customers/{id:int}")]
    public async Task<ActionResult<AdminCustomerDetailDto>> GetCustomerById(int id, CancellationToken ct)
    {
        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .Include(c => c.LoyaltyCards).ThenInclude(lc => lc.Stamps).ThenInclude(s => s.Booking)
            .Include(c => c.LoyaltyCards).ThenInclude(lc => lc.Reward)
            .Include(c => c.Bookings).ThenInclude(b => b.VerifiedByAdmin)
            .Include(c => c.Bookings).ThenInclude(b => b.LoyaltyStamp)
            .Include(c => c.Rewards).ThenInclude(r => r.RedeemedByAdmin)
            .Include(c => c.Rewards).ThenInclude(r => r.Card)
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.CustomerId == id, ct);

        if (customer is null)
        {
            return NotFound(new { message = "Customer not found." });
        }

        var cards = customer.LoyaltyCards.OrderByDescending(lc => lc.CycleNumber).ToList();
        var activeCard = cards.FirstOrDefault(lc => lc.IsActive) ?? cards.First();
        var mappedCards = cards.Select(CustomerHelpers.MapLoyaltyCard).ToList();
        var mappedActive = mappedCards.First(c => c.CardId == activeCard.CardId);
        var pastCards = mappedCards.Where(c => c.CardId != activeCard.CardId).ToList();

        var rawToken = _qrCodeService.DecryptToken(customer.EncryptedQRToken);
        var qrUrl = _qrCodeService.BuildCustomerQrUrl(rawToken);
        var mobile = customer.User.PhoneNumber ?? string.Empty;

        return Ok(new AdminCustomerDetailDto
        {
            Profile = new CustomerProfileDto
            {
                CustomerId = customer.CustomerId,
                CustomerCode = customer.CustomerCode,
                FullName = customer.FullName,
                BusinessName = customer.BusinessName,
                City = customer.City,
                MobileNumber = mobile,
                MaskedMobile = CustomerHelpers.MaskMobile(mobile),
                IsActive = customer.User.IsActive,
                CreatedAt = customer.CreatedAt,
                StampCount = activeCard.StampCount,
                TargetStamps = activeCard.TargetStamps,
                RewardStatus = activeCard.RewardStatus,
                CycleNumber = activeCard.CycleNumber
            },
            Qr = new CustomerQrResponse
            {
                CustomerCode = customer.CustomerCode,
                FullName = customer.FullName,
                QrUrl = qrUrl,
                QrImageBase64 = _qrCodeService.GenerateQrPngBase64(qrUrl)
            },
            ActiveCard = mappedActive,
            PastCards = pastCards,
            Bookings = customer.Bookings
                .OrderByDescending(b => b.CreatedAt)
                .ThenByDescending(b => b.BookingId)
                .Select(CustomerHelpers.MapAdminBooking)
                .ToList(),
            Rewards = customer.Rewards
                .OrderByDescending(r => r.UnlockedDate)
                .Select(r => new AdminRewardDto
                {
                    RewardId = r.RewardId,
                    CustomerId = customer.CustomerId,
                    CustomerCode = customer.CustomerCode,
                    CustomerName = customer.FullName,
                    CustomerMobile = mobile,
                    CardId = r.CardId,
                    CycleNumber = r.Card.CycleNumber,
                    RewardAmount = r.RewardAmount,
                    RewardStatus = r.RewardStatus,
                    UnlockedDate = r.UnlockedDate,
                    RedeemedDate = r.RedeemedDate,
                    RedeemedByAdminName = r.RedeemedByAdmin?.UserName
                }).ToList()
        });
    }

    [HttpGet("customers/by-qr")]
    public async Task<ActionResult<AdminCustomerListItemDto>> LookupCustomerByQr([FromQuery] string input, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return BadRequest(new { message = "QR token or URL is required." });
        }

        var token = _qrCodeService.ExtractTokenFromInput(input);
        var hash = _qrCodeService.HashToken(token);

        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .Include(c => c.LoyaltyCards)
            .Include(c => c.Bookings)
            .Include(c => c.Rewards)
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.QRTokenHash == hash, ct);

        if (customer is null)
        {
            return NotFound(new { message = "No customer matches this QR code." });
        }

        var activeCard = customer.LoyaltyCards.FirstOrDefault(lc => lc.IsActive)
            ?? customer.LoyaltyCards.OrderByDescending(lc => lc.CycleNumber).FirstOrDefault();

        return Ok(new AdminCustomerListItemDto
        {
            CustomerId = customer.CustomerId,
            CustomerCode = customer.CustomerCode,
            FullName = customer.FullName,
            BusinessName = customer.BusinessName,
            City = customer.City,
            MobileNumber = customer.User.PhoneNumber ?? string.Empty,
            IsActive = customer.User.IsActive,
            CurrentStampCount = activeCard?.StampCount ?? 0,
            TargetStamps = activeCard?.TargetStamps ?? 10,
            CurrentRewardStatus = activeCard?.RewardStatus ?? CardRewardStatuses.InProgress,
            CycleNumber = activeCard?.CycleNumber ?? 1,
            TotalBookings = customer.Bookings.Count,
            AvailableRewardsCount = customer.Rewards.Count(r => r.RewardStatus == RewardStatuses.Available),
            RedeemedRewardsCount = customer.Rewards.Count(r => r.RewardStatus == RewardStatuses.Redeemed),
            CreatedAt = customer.CreatedAt
        });
    }

    [HttpPost("customers/{id:int}/toggle-active")]
    public async Task<IActionResult> ToggleCustomerActive(int id, CancellationToken ct)
    {
        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.CustomerId == id, ct);

        if (customer is null)
        {
            return NotFound(new { message = "Customer not found." });
        }

        customer.User.IsActive = !customer.User.IsActive;
        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = customer.User.IsActive ? "CustomerEnabled" : "CustomerDisabled",
            EntityType = "CustomerProfile",
            EntityId = customer.CustomerId.ToString(),
            Details = $"{(customer.User.IsActive ? "Enabled" : "Disabled")} customer account {customer.CustomerCode} ({customer.FullName}).",
            CreatedAt = DateTime.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        return Ok(new { isActive = customer.User.IsActive });
    }

    [HttpPost("customers/{id:int}/reset-password")]
    public async Task<IActionResult> ResetCustomerPassword(int id, [FromBody] AdminResetPasswordRequest request, CancellationToken ct)
    {
        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.CustomerId == id, ct);

        if (customer is null)
        {
            return NotFound(new { message = "Customer not found." });
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(customer.User);
        var result = await _userManager.ResetPasswordAsync(customer.User, token, request.NewPassword);
        if (!result.Succeeded)
        {
            return BadRequest(new { message = string.Join(" ", result.Errors.Select(e => e.Description)) });
        }

        var pendingRequests = await _db.PasswordResetRequests
            .Where(p => p.CustomerId == id && p.Status == "Pending")
            .ToListAsync(ct);

        var now = DateTime.UtcNow;
        foreach (var pr in pendingRequests)
        {
            pr.Status = "Completed";
            pr.ResolvedAt = now;
            pr.ResolvedByAdminId = CurrentAdminId;
        }

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = "CustomerPasswordReset",
            EntityType = "CustomerProfile",
            EntityId = customer.CustomerId.ToString(),
            Details = $"Admin reset password for customer {customer.CustomerCode} ({customer.FullName}).",
            CreatedAt = now
        });

        await _db.SaveChangesAsync(ct);
        return Ok(new { message = $"Password reset successfully for {customer.FullName}." });
    }

    [HttpGet("password-resets")]
    public async Task<ActionResult<List<PasswordResetRequestDto>>> GetPasswordResetRequests(CancellationToken ct)
    {
        var requests = await _db.PasswordResetRequests
            .Include(p => p.Customer)
            .AsNoTracking()
            .OrderBy(p => p.Status == "Pending" ? 0 : 1)
            .ThenByDescending(p => p.RequestedAt)
            .Take(50)
            .Select(p => new PasswordResetRequestDto
            {
                RequestId = p.RequestId,
                CustomerId = p.CustomerId,
                CustomerCode = p.Customer.CustomerCode,
                CustomerName = p.Customer.FullName,
                MobileNumber = p.MobileNumber,
                Status = p.Status,
                RequestedAt = p.RequestedAt,
                ResolvedAt = p.ResolvedAt
            })
            .ToListAsync(ct);

        return Ok(requests);
    }

    [HttpPost("admins")]
    public async Task<IActionResult> CreateAdmin([FromBody] CreateAdminRequest request, CancellationToken ct)
    {
        var username = request.Username.Trim();
        var email = request.Email.Trim();

        if (await _userManager.FindByNameAsync(username) is not null)
        {
            return Conflict(new { message = "Username is already in use." });
        }

        if (await _userManager.FindByEmailAsync(email) is not null)
        {
            return Conflict(new { message = "Email is already in use." });
        }

        var admin = new ApplicationUser
        {
            UserName = username,
            Email = email,
            EmailConfirmed = true,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        var result = await _userManager.CreateAsync(admin, request.Password);
        if (!result.Succeeded)
        {
            return BadRequest(new { message = string.Join(" ", result.Errors.Select(e => e.Description)) });
        }

        await _userManager.AddToRoleAsync(admin, AppRoles.Admin);

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = "AdminCreated",
            EntityType = "ApplicationUser",
            EntityId = admin.Id,
            Details = $"Created authorized admin account '{username}' ({email}).",
            CreatedAt = DateTime.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        return Created("", new { admin.Id, admin.UserName, admin.Email });
    }

    [HttpGet("bookings")]
    public async Task<ActionResult<List<AdminBookingDto>>> GetBookings(
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int? customerId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        CancellationToken ct)
    {
        var query = _db.Bookings
            .Include(b => b.Customer).ThenInclude(c => c.User)
            .Include(b => b.VerifiedByAdmin)
            .Include(b => b.LoyaltyStamp)
            .AsNoTracking()
            .AsQueryable();

        if (customerId.HasValue)
        {
            query = query.Where(b => b.CustomerId == customerId.Value);
        }

        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var normalizedStatus = BookingStatuses.Normalize(status) ?? status.Trim();
            query = query.Where(b => b.BookingStatus == normalizedStatus);
        }

        if (fromDate.HasValue)
        {
            var from = fromDate.Value.Date;
            query = query.Where(b => b.PreferredBookingDate >= from || b.BookingDate >= from);
        }

        if (toDate.HasValue)
        {
            var toExclusive = toDate.Value.Date.AddDays(1);
            query = query.Where(b => b.PreferredBookingDate < toExclusive || b.BookingDate < toExclusive);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(b =>
                b.BookingNumber.Contains(term) ||
                b.Customer.FullName.Contains(term) ||
                b.Customer.CustomerCode.Contains(term) ||
                b.PickupLocation.Contains(term) ||
                b.DropLocation.Contains(term) ||
                (b.Customer.User.PhoneNumber != null && b.Customer.User.PhoneNumber.Contains(term)));
        }

        var list = (await query
            .OrderBy(b => b.BookingStatus == BookingStatuses.Pending ? 0 : 1)
            .ThenByDescending(b => b.CreatedAt)
            .ThenByDescending(b => b.BookingId)
            .ToListAsync(ct))
            .Select(CustomerHelpers.MapAdminBooking)
            .ToList();

        return Ok(list);
    }

    [HttpGet("bookings/{id:int}")]
    public async Task<ActionResult<AdminBookingDto>> GetBookingById(int id, CancellationToken ct)
    {
        var booking = await _db.Bookings
            .Include(b => b.Customer).ThenInclude(c => c.User)
            .Include(b => b.VerifiedByAdmin)
            .Include(b => b.LoyaltyStamp)
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.BookingId == id, ct);

        if (booking is null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        return Ok(CustomerHelpers.MapAdminBooking(booking));
    }

    [HttpPost("bookings")]
    public async Task<ActionResult<AdminBookingDto>> CreateBooking([FromBody] CreateBookingRequest request, CancellationToken ct)
    {
        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.CustomerId == request.CustomerId, ct);

        if (customer is null)
        {
            return NotFound(new { message = "Selected customer was not found." });
        }

        var canonicalInitial = BookingStatuses.Normalize(request.InitialStatus) ?? BookingStatuses.Approved;
        if (canonicalInitial == BookingStatuses.Completed)
        {
            return BadRequest(new { message = "New bookings must start as Pending, Approved, or In Progress, then be marked Completed and verified to award a stamp." });
        }

        string bookingNumber;
        if (string.IsNullOrWhiteSpace(request.BookingNumber))
        {
            var nextSeq = (await _db.Bookings.MaxAsync(b => (int?)b.BookingId, ct) ?? 0) + 1001;
            bookingNumber = $"MT-BK-{nextSeq}";
            while (await _db.Bookings.AnyAsync(b => b.BookingNumber == bookingNumber, ct))
            {
                nextSeq++;
                bookingNumber = $"MT-BK-{nextSeq}";
            }
        }
        else
        {
            bookingNumber = request.BookingNumber.Trim().ToUpperInvariant();
            if (await _db.Bookings.AnyAsync(b => b.BookingNumber == bookingNumber, ct))
            {
                return Conflict(new { message = $"Booking number '{bookingNumber}' already exists." });
            }
        }

        var pickup = !string.IsNullOrWhiteSpace(request.PickupLocation)
            ? request.PickupLocation.Trim()
            : (request.Origin?.Trim() ?? string.Empty);
        var drop = !string.IsNullOrWhiteSpace(request.DropLocation)
            ? request.DropLocation.Trim()
            : (request.Destination?.Trim() ?? string.Empty);
        var now = DateTime.UtcNow;
        var preferredDate = request.PreferredBookingDate ?? request.BookingDate ?? now;

        var booking = new Booking
        {
            BookingNumber = bookingNumber,
            CustomerId = customer.CustomerId,
            BookingDate = preferredDate,
            PreferredBookingDate = preferredDate,
            Amount = request.Amount,
            PickupLocation = pickup,
            DropLocation = drop,
            LoadDescription = request.LoadDescription?.Trim() ?? "Transport Booking",
            ApproximateQuantity = string.IsNullOrWhiteSpace(request.ApproximateQuantity) ? null : request.ApproximateQuantity.Trim(),
            AdditionalInstructions = string.IsNullOrWhiteSpace(request.AdditionalInstructions) ? request.Notes?.Trim() : request.AdditionalInstructions.Trim(),
            Origin = string.IsNullOrWhiteSpace(request.Origin) ? (pickup.Length > 120 ? pickup[..120] : pickup) : request.Origin.Trim(),
            Destination = string.IsNullOrWhiteSpace(request.Destination) ? (drop.Length > 120 ? drop[..120] : drop) : request.Destination.Trim(),
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            BookingStatus = canonicalInitial,
            IsEligibleForStamp = true,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync(ct);

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = "BookingCreated",
            EntityType = "Booking",
            EntityId = booking.BookingId.ToString(),
            Details = $"Created booking {booking.BookingNumber} for {customer.CustomerCode} ({customer.FullName}), Amount ₹{booking.Amount:0.##}.",
            CreatedAt = now
        });
        await _db.SaveChangesAsync(ct);

        booking.Customer = customer;
        return Created("", CustomerHelpers.MapAdminBooking(booking));
    }

    [HttpPut("bookings/{id:int}/approve")]
    public async Task<ActionResult<AdminBookingDto>> ApproveBooking(int id, [FromBody] ApproveRejectBookingRequest? request, CancellationToken ct)
    {
        var booking = await _db.Bookings
            .Include(b => b.Customer).ThenInclude(c => c.User)
            .Include(b => b.VerifiedByAdmin)
            .Include(b => b.LoyaltyStamp)
            .FirstOrDefaultAsync(b => b.BookingId == id, ct);

        if (booking is null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        if (booking.BookingStatus != BookingStatuses.Pending)
        {
            return BadRequest(new { message = $"Only Pending bookings can be approved. Current status is '{booking.BookingStatus}'." });
        }

        var now = DateTime.UtcNow;
        booking.BookingStatus = BookingStatuses.Approved;
        if (request?.Amount is decimal amt)
        {
            booking.Amount = amt;
        }
        if (!string.IsNullOrWhiteSpace(request?.AdminRemarks))
        {
            booking.AdminRemarks = request.AdminRemarks.Trim();
        }
        booking.UpdatedAt = now;

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = "BookingApproved",
            EntityType = "Booking",
            EntityId = booking.BookingId.ToString(),
            Details = $"Approved booking {booking.BookingNumber} for {booking.Customer.CustomerCode} ({booking.Customer.FullName}).{(string.IsNullOrWhiteSpace(booking.AdminRemarks) ? "" : $" Remarks: {booking.AdminRemarks}")}",
            CreatedAt = now
        });

        await _db.SaveChangesAsync(ct);
        return Ok(CustomerHelpers.MapAdminBooking(booking));
    }

    [HttpPut("bookings/{id:int}/reject")]
    public async Task<ActionResult<AdminBookingDto>> RejectBooking(int id, [FromBody] ApproveRejectBookingRequest? request, CancellationToken ct)
    {
        var booking = await _db.Bookings
            .Include(b => b.Customer).ThenInclude(c => c.User)
            .Include(b => b.VerifiedByAdmin)
            .Include(b => b.LoyaltyStamp)
            .FirstOrDefaultAsync(b => b.BookingId == id, ct);

        if (booking is null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        if (booking.LoyaltyStamp is not null)
        {
            return BadRequest(new { message = "Cannot reject a booking that has already been awarded a stamp." });
        }

        if (booking.BookingStatus == BookingStatuses.Completed)
        {
            return BadRequest(new { message = "Completed bookings cannot be rejected." });
        }

        var now = DateTime.UtcNow;
        booking.BookingStatus = BookingStatuses.Rejected;
        booking.IsEligibleForStamp = false;
        if (!string.IsNullOrWhiteSpace(request?.AdminRemarks))
        {
            booking.AdminRemarks = request.AdminRemarks.Trim();
        }
        booking.UpdatedAt = now;

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = "BookingRejected",
            EntityType = "Booking",
            EntityId = booking.BookingId.ToString(),
            Details = $"Rejected booking {booking.BookingNumber} for {booking.Customer.CustomerCode} ({booking.Customer.FullName}).{(string.IsNullOrWhiteSpace(booking.AdminRemarks) ? "" : $" Remarks: {booking.AdminRemarks}")}",
            CreatedAt = now
        });

        await _db.SaveChangesAsync(ct);
        return Ok(CustomerHelpers.MapAdminBooking(booking));
    }

    [HttpPut("bookings/{id:int}/status")]
    public async Task<ActionResult<AdminBookingDto>> UpdateBookingStatus(int id, [FromBody] UpdateBookingStatusRequest request, CancellationToken ct)
    {
        var canonicalStatus = BookingStatuses.Normalize(request.Status);
        if (canonicalStatus is null)
        {
            return BadRequest(new { message = "Invalid booking status." });
        }

        var booking = await _db.Bookings
            .Include(b => b.Customer).ThenInclude(c => c.User)
            .Include(b => b.VerifiedByAdmin)
            .Include(b => b.LoyaltyStamp)
            .FirstOrDefaultAsync(b => b.BookingId == id, ct);

        if (booking is null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        if (booking.LoyaltyStamp is not null)
        {
            return BadRequest(new { message = "Cannot change status of a verified booking that already has a stamp. Use stamp correction in Loyalty Stamps if needed." });
        }

        var now = DateTime.UtcNow;
        var oldStatus = booking.BookingStatus;
        booking.BookingStatus = canonicalStatus;
        booking.UpdatedAt = now;

        if (request.Amount.HasValue)
        {
            booking.Amount = request.Amount.Value;
        }

        if (!string.IsNullOrWhiteSpace(request.AdminRemarks))
        {
            booking.AdminRemarks = request.AdminRemarks.Trim();
        }

        if (request.IsEligibleForStamp.HasValue)
        {
            booking.IsEligibleForStamp = request.IsEligibleForStamp.Value;
        }

        if (canonicalStatus == BookingStatuses.Completed)
        {
            booking.CompletedAt ??= now;
        }
        else if (canonicalStatus == BookingStatuses.Cancelled || canonicalStatus == BookingStatuses.Rejected)
        {
            booking.IsEligibleForStamp = false;
        }

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = CurrentAdminId,
            Action = "BookingStatusUpdated",
            EntityType = "Booking",
            EntityId = booking.BookingId.ToString(),
            Details = $"Updated booking {booking.BookingNumber} status: {oldStatus} -> {canonicalStatus}.",
            CreatedAt = now
        });
        await _db.SaveChangesAsync(ct);

        return Ok(CustomerHelpers.MapAdminBooking(booking));
    }

    [HttpPost("bookings/{id:int}/verify")]
    public async Task<ActionResult<VerifyBookingResponse>> VerifyBooking(int id, [FromBody] VerifyBookingRequest? request, CancellationToken ct)
    {
        var result = await _loyaltyService.VerifyBookingAndAwardStampAsync(id, CurrentAdminId, request, ct);
        return Ok(result);
    }

    [HttpGet("stamps")]
    public async Task<ActionResult<List<AdminStampDto>>> GetStamps(CancellationToken ct)
    {
        var stamps = await _db.LoyaltyStamps
            .Include(s => s.Customer).ThenInclude(c => c.User)
            .Include(s => s.Card)
            .Include(s => s.Booking)
            .Include(s => s.AwardedByAdmin)
            .AsNoTracking()
            .OrderByDescending(s => s.EarnedDate)
            .Select(s => new AdminStampDto
            {
                StampId = s.StampId,
                CustomerId = s.CustomerId,
                CustomerCode = s.Customer.CustomerCode,
                CustomerName = s.Customer.FullName,
                CustomerMobile = s.Customer.User.PhoneNumber ?? string.Empty,
                CardId = s.CardId,
                CycleNumber = s.Card.CycleNumber,
                BookingId = s.BookingId,
                BookingNumber = s.Booking.BookingNumber,
                BookingAmount = s.Booking.Amount,
                EarnedDate = s.EarnedDate,
                AwardedByAdminName = s.AwardedByAdmin.UserName ?? s.AwardedByAdmin.Email ?? "Admin",
                CanReverse = s.Card.IsActive && s.Card.RewardStatus != CardRewardStatuses.Redeemed
            })
            .ToListAsync(ct);

        return Ok(stamps);
    }

    [HttpPost("stamps/{id:int}/reverse")]
    public async Task<IActionResult> ReverseStamp(int id, [FromBody] ReverseStampRequest request, CancellationToken ct)
    {
        await _loyaltyService.ReverseStampAsync(id, CurrentAdminId, request, ct);
        return Ok(new { message = "Stamp reversed and logged to audit trail." });
    }

    [HttpGet("rewards")]
    public async Task<ActionResult<List<AdminRewardDto>>> GetRewards([FromQuery] string? status, CancellationToken ct)
    {
        var query = _db.Rewards
            .Include(r => r.Customer).ThenInclude(c => c.User)
            .Include(r => r.Card)
            .Include(r => r.RedeemedByAdmin)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.RewardStatus == status);
        }

        var rewards = await query
            .OrderBy(r => r.RewardStatus == RewardStatuses.Available ? 0 : 1)
            .ThenByDescending(r => r.UnlockedDate)
            .Select(r => new AdminRewardDto
            {
                RewardId = r.RewardId,
                CustomerId = r.CustomerId,
                CustomerCode = r.Customer.CustomerCode,
                CustomerName = r.Customer.FullName,
                CustomerMobile = r.Customer.User.PhoneNumber ?? string.Empty,
                CardId = r.CardId,
                CycleNumber = r.Card.CycleNumber,
                RewardAmount = r.RewardAmount,
                RewardStatus = r.RewardStatus,
                UnlockedDate = r.UnlockedDate,
                RedeemedDate = r.RedeemedDate,
                RedeemedByAdminName = r.RedeemedByAdmin != null ? r.RedeemedByAdmin.UserName : null
            })
            .ToListAsync(ct);

        return Ok(rewards);
    }

    [HttpPut("rewards/{id:int}/redeem")]
    public async Task<ActionResult<AdminRewardDto>> RedeemReward(int id, CancellationToken ct)
    {
        var result = await _loyaltyService.RedeemRewardAsync(id, CurrentAdminId, ct);
        return Ok(result);
    }

    [HttpGet("audit-logs")]
    public async Task<ActionResult<List<AuditLogDto>>> GetAuditLogs(CancellationToken ct)
    {
        var logs = await _db.AuditLogs
            .Include(a => a.AdminUser)
            .AsNoTracking()
            .OrderByDescending(a => a.CreatedAt)
            .Take(100)
            .Select(a => new AuditLogDto
            {
                AuditLogId = a.AuditLogId,
                AdminUserName = a.AdminUser != null ? (a.AdminUser.UserName ?? a.AdminUser.Email ?? "Admin") : "System",
                Action = a.Action,
                EntityType = a.EntityType,
                EntityId = a.EntityId,
                Details = a.Details,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(logs);
    }
}
