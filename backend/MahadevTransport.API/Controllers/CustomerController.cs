using System.Security.Claims;
using MahadevTransport.API.Authorization;
using MahadevTransport.API.Data;
using MahadevTransport.API.DTOs;
using MahadevTransport.API.Models;
using MahadevTransport.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MahadevTransport.API.Controllers;

[ApiController]
[Route("api/customer")]
[Authorize(Policy = RolePolicies.RequireCustomer)]
public class CustomerController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IQrCodeService _qrCodeService;

    public CustomerController(ApplicationDbContext db, IQrCodeService qrCodeService)
    {
        _db = db;
        _qrCodeService = qrCodeService;
    }

    private async Task<CustomerProfile> GetCurrentCustomerAsync(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException("User identity missing.");

        var customer = await _db.CustomerProfiles
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.UserId == userId, ct);

        return customer ?? throw new NotFoundException("Customer profile not found.");
    }

    [HttpGet("profile")]
    public async Task<ActionResult<CustomerProfileDto>> GetProfile(CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);
        var activeCard = await _db.LoyaltyCards.AsNoTracking()
            .FirstOrDefaultAsync(lc => lc.CustomerId == customer.CustomerId && lc.IsActive, ct);

        var mobile = customer.User.PhoneNumber ?? string.Empty;

        return Ok(new CustomerProfileDto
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
            StampCount = activeCard?.StampCount ?? 0,
            TargetStamps = activeCard?.TargetStamps ?? 10,
            RewardStatus = activeCard?.RewardStatus ?? CardRewardStatuses.InProgress,
            CycleNumber = activeCard?.CycleNumber ?? 1
        });
    }

    [HttpGet("loyalty-card")]
    public async Task<ActionResult<CustomerLoyaltyResponse>> GetLoyaltyCard(CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);

        var cards = await _db.LoyaltyCards
            .Include(lc => lc.Stamps).ThenInclude(s => s.Booking)
            .Include(lc => lc.Reward)
            .AsNoTracking()
            .Where(lc => lc.CustomerId == customer.CustomerId)
            .OrderByDescending(lc => lc.CycleNumber)
            .ToListAsync(ct);

        var activeCard = cards.FirstOrDefault(c => c.IsActive) ?? cards.FirstOrDefault();
        if (activeCard is null)
        {
            throw new NotFoundException("Loyalty card not found.");
        }

        var mappedCards = cards.Select(CustomerHelpers.MapLoyaltyCard).ToList();
        var mappedActive = mappedCards.First(c => c.CardId == activeCard.CardId);
        var pastCards = mappedCards.Where(c => c.CardId != activeCard.CardId).ToList();

        var rewards = await _db.Rewards
            .Include(r => r.Card)
            .AsNoTracking()
            .Where(r => r.CustomerId == customer.CustomerId)
            .OrderByDescending(r => r.UnlockedDate)
            .Select(r => new RewardSummaryDto
            {
                RewardId = r.RewardId,
                CardId = r.CardId,
                CycleNumber = r.Card.CycleNumber,
                RewardAmount = r.RewardAmount,
                RewardStatus = r.RewardStatus,
                UnlockedDate = r.UnlockedDate,
                RedeemedDate = r.RedeemedDate
            })
            .ToListAsync(ct);

        return Ok(new CustomerLoyaltyResponse
        {
            CustomerCode = customer.CustomerCode,
            FullName = customer.FullName,
            ActiveCard = mappedActive,
            PastCards = pastCards,
            AvailableReward = rewards.FirstOrDefault(r => r.RewardStatus == RewardStatuses.Available),
            RewardHistory = rewards
        });
    }

    [HttpGet("qr")]
    public async Task<ActionResult<CustomerQrResponse>> GetQr(CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);
        var rawToken = _qrCodeService.DecryptToken(customer.EncryptedQRToken);
        var qrUrl = _qrCodeService.BuildCustomerQrUrl(rawToken);
        var qrImage = _qrCodeService.GenerateQrPngBase64(qrUrl);

        return Ok(new CustomerQrResponse
        {
            CustomerCode = customer.CustomerCode,
            FullName = customer.FullName,
            QrUrl = qrUrl,
            QrImageBase64 = qrImage
        });
    }

    [HttpGet("bookings")]
    public async Task<ActionResult<List<CustomerBookingDto>>> GetBookings(CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);

        var bookings = await _db.Bookings
            .Include(b => b.LoyaltyStamp)
            .AsNoTracking()
            .Where(b => b.CustomerId == customer.CustomerId)
            .OrderByDescending(b => b.CreatedAt)
            .ThenByDescending(b => b.BookingId)
            .ToListAsync(ct);

        return Ok(bookings.Select(CustomerHelpers.MapCustomerBooking).ToList());
    }

    [HttpGet("bookings/{id:int}")]
    public async Task<ActionResult<CustomerBookingDto>> GetBookingById(int id, CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);

        var booking = await _db.Bookings
            .Include(b => b.LoyaltyStamp)
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.BookingId == id, ct);

        if (booking is null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        if (booking.CustomerId != customer.CustomerId)
        {
            return Forbid();
        }

        return Ok(CustomerHelpers.MapCustomerBooking(booking));
    }

    [HttpPost("bookings")]
    public async Task<ActionResult<CustomerBookingDto>> SubmitBooking([FromBody] CreateCustomerBookingRequest request, CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);

        if (!request.PreferredBookingDate.HasValue)
        {
            return BadRequest(new { message = "Preferred Booking Date is required." });
        }

        var pickup = request.PickupLocation.Trim();
        var drop = request.DropLocation.Trim();
        var loadDesc = request.LoadDescription.Trim();
        if (string.IsNullOrWhiteSpace(pickup) || string.IsNullOrWhiteSpace(drop) || string.IsNullOrWhiteSpace(loadDesc))
        {
            return BadRequest(new { message = "Pickup Location, Drop Location, and Load Description are required." });
        }

        var nextSeq = (await _db.Bookings.MaxAsync(b => (int?)b.BookingId, ct) ?? 0) + 1001;
        var bookingNumber = $"MT-BK-{nextSeq}";
        while (await _db.Bookings.AnyAsync(b => b.BookingNumber == bookingNumber, ct))
        {
            nextSeq++;
            bookingNumber = $"MT-BK-{nextSeq}";
        }

        var now = DateTime.UtcNow;
        var booking = new Booking
        {
            BookingNumber = bookingNumber,
            CustomerId = customer.CustomerId,
            BookingDate = request.PreferredBookingDate.Value,
            PreferredBookingDate = request.PreferredBookingDate.Value,
            Amount = 0m,
            PickupLocation = pickup,
            DropLocation = drop,
            LoadDescription = loadDesc,
            ApproximateQuantity = string.IsNullOrWhiteSpace(request.ApproximateQuantity) ? null : request.ApproximateQuantity.Trim(),
            AdditionalInstructions = string.IsNullOrWhiteSpace(request.AdditionalInstructions) ? null : request.AdditionalInstructions.Trim(),
            Origin = pickup.Length > 120 ? pickup[..120] : pickup,
            Destination = drop.Length > 120 ? drop[..120] : drop,
            Notes = string.IsNullOrWhiteSpace(request.AdditionalInstructions) ? null : request.AdditionalInstructions.Trim(),
            BookingStatus = BookingStatuses.Pending,
            IsEligibleForStamp = true,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetBookingById), new { id = booking.BookingId }, CustomerHelpers.MapCustomerBooking(booking));
    }

    [HttpGet("qr-verify/{token}")]
    public async Task<IActionResult> VerifyScannedQrOwnership(string token, CancellationToken ct)
    {
        var customer = await GetCurrentCustomerAsync(ct);
        var tokenHash = _qrCodeService.HashToken(token);
        if (!string.Equals(customer.QRTokenHash, tokenHash, StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        return Ok(new { matches = true, customerCode = customer.CustomerCode });
    }
}
