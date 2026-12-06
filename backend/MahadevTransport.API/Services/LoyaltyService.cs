using MahadevTransport.API.Data;
using MahadevTransport.API.DTOs;
using MahadevTransport.API.Models;
using Microsoft.EntityFrameworkCore;

namespace MahadevTransport.API.Services;

public class BusinessRuleException : Exception
{
    public BusinessRuleException(string message) : base(message) { }
}

public class NotFoundException : Exception
{
    public NotFoundException(string message) : base(message) { }
}

public interface ILoyaltyService
{
    Task<VerifyBookingResponse> VerifyBookingAndAwardStampAsync(int bookingId, string adminUserId, VerifyBookingRequest? request = null, CancellationToken ct = default);
    Task<AdminRewardDto> RedeemRewardAsync(int rewardId, string adminUserId, CancellationToken ct = default);
    Task ReverseStampAsync(int stampId, string adminUserId, ReverseStampRequest request, CancellationToken ct = default);
}

public class LoyaltyService : ILoyaltyService
{
    private readonly ApplicationDbContext _db;

    public LoyaltyService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<VerifyBookingResponse> VerifyBookingAndAwardStampAsync(int bookingId, string adminUserId, VerifyBookingRequest? request = null, CancellationToken ct = default)
    {
        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var booking = await _db.Bookings
            .Include(b => b.Customer)
            .Include(b => b.LoyaltyStamp)
            .FirstOrDefaultAsync(b => b.BookingId == bookingId, ct)
            ?? throw new NotFoundException($"Booking #{bookingId} was not found.");

        if (request?.CustomerId is int expectedCustomerId && booking.CustomerId != expectedCustomerId)
        {
            throw new BusinessRuleException("Booking does not belong to the specified customer.");
        }

        if (booking.LoyaltyStamp is not null || await _db.LoyaltyStamps.AnyAsync(s => s.BookingId == bookingId, ct))
        {
            throw new BusinessRuleException("This booking has already been used to award a loyalty stamp.");
        }

        if (!booking.BookingStatus.Equals(BookingStatuses.Completed, StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException(
                $"Only Completed bookings can be verified for a loyalty stamp. Current status is '{booking.BookingStatus}'.");
        }

        if (!booking.IsEligibleForStamp)
        {
            throw new BusinessRuleException("This booking is marked as ineligible for a loyalty stamp.");
        }

        var activeCard = await _db.LoyaltyCards
            .FirstOrDefaultAsync(lc => lc.CustomerId == booking.CustomerId && lc.IsActive, ct)
            ?? throw new BusinessRuleException("Customer does not have an active loyalty card.");

        if (activeCard.StampCount >= activeCard.TargetStamps)
        {
            throw new BusinessRuleException(
                $"Customer {booking.Customer.FullName} already has {activeCard.StampCount}/{activeCard.TargetStamps} stamps on Cycle #{activeCard.CycleNumber}. Please redeem their unlocked ₹500 reward first to start the next 10-stamp cycle.");
        }

        var now = DateTime.UtcNow;
        var previousCount = activeCard.StampCount;

        if (request?.Amount is decimal verifiedAmount)
        {
            booking.Amount = verifiedAmount;
        }
        if (!string.IsNullOrWhiteSpace(request?.AdminRemarks))
        {
            booking.AdminRemarks = request.AdminRemarks.Trim();
        }

        booking.BookingStatus = BookingStatuses.Completed;
        booking.CompletedAt ??= now;
        booking.VerifiedByAdminId = adminUserId;
        booking.VerifiedAt = now;
        booking.UpdatedAt = now;

        var stamp = new LoyaltyStamp
        {
            CustomerId = booking.CustomerId,
            CardId = activeCard.CardId,
            BookingId = booking.BookingId,
            EarnedDate = now,
            AwardedByAdminId = adminUserId
        };
        _db.LoyaltyStamps.Add(stamp);

        activeCard.StampCount += 1;

        Reward? unlockedReward = null;
        if (activeCard.StampCount >= activeCard.TargetStamps)
        {
            activeCard.RewardStatus = CardRewardStatuses.Unlocked;
            unlockedReward = new Reward
            {
                CustomerId = booking.CustomerId,
                CardId = activeCard.CardId,
                RewardAmount = 500m,
                RewardStatus = RewardStatuses.Available,
                UnlockedDate = now
            };
            _db.Rewards.Add(unlockedReward);
        }

        await _db.SaveChangesAsync(ct);

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = adminUserId,
            Action = "BookingVerifiedAndStampAwarded",
            EntityType = "Booking",
            EntityId = booking.BookingId.ToString(),
            Details = $"Verified booking {booking.BookingNumber} for {booking.Customer.CustomerCode} ({booking.Customer.FullName}). Stamp progress: {previousCount}/{activeCard.TargetStamps} -> {activeCard.StampCount}/{activeCard.TargetStamps}.",
            CreatedAt = now
        });

        if (unlockedReward is not null)
        {
            _db.AuditLogs.Add(new AuditLog
            {
                AdminUserId = adminUserId,
                Action = "RewardUnlocked",
                EntityType = "Reward",
                EntityId = unlockedReward.RewardId.ToString(),
                Details = $"Customer {booking.Customer.CustomerCode} ({booking.Customer.FullName}) completed {activeCard.TargetStamps}/{activeCard.TargetStamps} stamps on Cycle #{activeCard.CycleNumber} and unlocked ₹500 reward.",
                CreatedAt = now
            });
        }

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return new VerifyBookingResponse
        {
            BookingId = booking.BookingId,
            BookingNumber = booking.BookingNumber,
            CustomerId = booking.CustomerId,
            CustomerName = booking.Customer.FullName,
            PreviousStampCount = previousCount,
            NewStampCount = activeCard.StampCount,
            TargetStamps = activeCard.TargetStamps,
            RewardUnlocked = unlockedReward is not null,
            RewardId = unlockedReward?.RewardId,
            Message = unlockedReward is not null
                ? $"Stamp {activeCard.StampCount}/{activeCard.TargetStamps} awarded! ₹500 reward unlocked for {booking.Customer.FullName}."
                : $"Stamp {activeCard.StampCount}/{activeCard.TargetStamps} successfully awarded to {booking.Customer.FullName}."
        };
    }

    public async Task<AdminRewardDto> RedeemRewardAsync(int rewardId, string adminUserId, CancellationToken ct = default)
    {
        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var reward = await _db.Rewards
            .Include(r => r.Customer).ThenInclude(c => c.User)
            .Include(r => r.Card)
            .FirstOrDefaultAsync(r => r.RewardId == rewardId, ct)
            ?? throw new NotFoundException($"Reward #{rewardId} was not found.");

        if (!reward.RewardStatus.Equals(RewardStatuses.Available, StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException("This reward has already been redeemed.");
        }

        var now = DateTime.UtcNow;

        reward.RewardStatus = RewardStatuses.Redeemed;
        reward.RedeemedDate = now;
        reward.RedeemedByAdminId = adminUserId;

        reward.Card.RewardStatus = CardRewardStatuses.Redeemed;
        reward.Card.IsActive = false;
        reward.Card.CompletedAt = now;

        // Start a new 10-stamp loyalty card cycle while preserving previous card and reward history
        var newCard = new LoyaltyCard
        {
            CustomerId = reward.CustomerId,
            CycleNumber = reward.Card.CycleNumber + 1,
            StampCount = 0,
            TargetStamps = 10,
            RewardStatus = CardRewardStatuses.InProgress,
            IsActive = true,
            CreatedAt = now
        };
        _db.LoyaltyCards.Add(newCard);

        var admin = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == adminUserId, ct);

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = adminUserId,
            Action = "RewardRedeemed",
            EntityType = "Reward",
            EntityId = reward.RewardId.ToString(),
            Details = $"Redeemed ₹{reward.RewardAmount:0.##} reward for {reward.Customer.CustomerCode} ({reward.Customer.FullName}, Cycle #{reward.Card.CycleNumber}). Started Cycle #{newCard.CycleNumber}.",
            CreatedAt = now
        });

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return new AdminRewardDto
        {
            RewardId = reward.RewardId,
            CustomerId = reward.CustomerId,
            CustomerCode = reward.Customer.CustomerCode,
            CustomerName = reward.Customer.FullName,
            CustomerMobile = reward.Customer.User.PhoneNumber ?? string.Empty,
            CardId = reward.CardId,
            CycleNumber = reward.Card.CycleNumber,
            RewardAmount = reward.RewardAmount,
            RewardStatus = reward.RewardStatus,
            UnlockedDate = reward.UnlockedDate,
            RedeemedDate = reward.RedeemedDate,
            RedeemedByAdminName = admin?.UserName ?? admin?.Email
        };
    }

    public async Task ReverseStampAsync(int stampId, string adminUserId, ReverseStampRequest request, CancellationToken ct = default)
    {
        if (!request.NewBookingStatus.Equals(BookingStatuses.Pending, StringComparison.OrdinalIgnoreCase) &&
            !request.NewBookingStatus.Equals(BookingStatuses.Cancelled, StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException("Reversed booking status must be Pending or Cancelled.");
        }

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var stamp = await _db.LoyaltyStamps
            .Include(s => s.Customer)
            .Include(s => s.Card).ThenInclude(c => c.Reward)
            .Include(s => s.Booking)
            .FirstOrDefaultAsync(s => s.StampId == stampId, ct)
            ?? throw new NotFoundException($"Stamp #{stampId} was not found.");

        if (!stamp.Card.IsActive || stamp.Card.RewardStatus == CardRewardStatuses.Redeemed)
        {
            throw new BusinessRuleException("Cannot reverse a stamp from a card whose reward has already been redeemed.");
        }

        var now = DateTime.UtcNow;
        var prevCount = stamp.Card.StampCount;

        if (stamp.Card.Reward is not null && stamp.Card.Reward.RewardStatus == RewardStatuses.Available)
        {
            _db.Rewards.Remove(stamp.Card.Reward);
            stamp.Card.RewardStatus = CardRewardStatuses.InProgress;
        }

        stamp.Card.StampCount = Math.Max(0, stamp.Card.StampCount - 1);
        stamp.Booking.BookingStatus = request.NewBookingStatus.Equals(BookingStatuses.Cancelled, StringComparison.OrdinalIgnoreCase)
            ? BookingStatuses.Cancelled
            : BookingStatuses.Pending;
        stamp.Booking.CompletedAt = null;
        stamp.Booking.VerifiedByAdminId = null;

        _db.LoyaltyStamps.Remove(stamp);

        _db.AuditLogs.Add(new AuditLog
        {
            AdminUserId = adminUserId,
            Action = "StampReversed",
            EntityType = "LoyaltyStamp",
            EntityId = stampId.ToString(),
            Details = $"Reversed stamp #{stampId} for booking {stamp.Booking.BookingNumber} ({stamp.Customer.CustomerCode}). Card Cycle #{stamp.Card.CycleNumber}: {prevCount} -> {stamp.Card.StampCount}. New booking status: {stamp.Booking.BookingStatus}. Reason: {request.Reason.Trim()}",
            CreatedAt = now
        });

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    }
}
