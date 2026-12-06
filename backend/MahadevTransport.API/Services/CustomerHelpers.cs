using MahadevTransport.API.DTOs;
using MahadevTransport.API.Models;

namespace MahadevTransport.API.Services;

public static class CustomerHelpers
{
    public static string NormalizeMobile(string mobile)
    {
        var digits = new string(mobile.Where(char.IsDigit).ToArray());
        if (digits.Length == 12 && digits.StartsWith("91"))
        {
            digits = digits[2..];
        }
        else if (digits.Length == 11 && digits.StartsWith("0"))
        {
            digits = digits[1..];
        }
        return digits;
    }

    public static bool IsValidMobile(string normalizedMobile)
    {
        return normalizedMobile.Length == 10 && normalizedMobile.All(char.IsDigit);
    }

    public static string MaskMobile(string mobile)
    {
        if (string.IsNullOrWhiteSpace(mobile) || mobile.Length < 6)
        {
            return mobile;
        }
        return $"{mobile[..2]}XXXX{mobile[^4..]}";
    }

    public static LoyaltyCardDto MapLoyaltyCard(LoyaltyCard card)
    {
        var orderedStamps = card.Stamps
            .OrderBy(s => s.EarnedDate)
            .ThenBy(s => s.StampId)
            .Select((s, index) => new StampSummaryDto
            {
                StampId = s.StampId,
                StampNumber = index + 1,
                BookingId = s.BookingId,
                BookingNumber = s.Booking?.BookingNumber ?? $"BK-{s.BookingId}",
                BookingAmount = s.Booking?.Amount ?? 0m,
                EarnedDate = s.EarnedDate
            })
            .ToList();

        return new LoyaltyCardDto
        {
            CardId = card.CardId,
            CycleNumber = card.CycleNumber,
            StampCount = card.StampCount,
            TargetStamps = card.TargetStamps,
            RewardStatus = card.RewardStatus,
            IsActive = card.IsActive,
            CreatedAt = card.CreatedAt,
            CompletedAt = card.CompletedAt,
            Stamps = orderedStamps,
            Reward = card.Reward is null ? null : new RewardSummaryDto
            {
                RewardId = card.Reward.RewardId,
                CardId = card.Reward.CardId,
                CycleNumber = card.CycleNumber,
                RewardAmount = card.Reward.RewardAmount,
                RewardStatus = card.Reward.RewardStatus,
                UnlockedDate = card.Reward.UnlockedDate,
                RedeemedDate = card.Reward.RedeemedDate
            }
        };
    }

    public static CustomerBookingDto MapCustomerBooking(Booking b)
    {
        return new CustomerBookingDto
        {
            BookingId = b.BookingId,
            BookingNumber = b.BookingNumber,
            BookingDate = b.BookingDate,
            PreferredBookingDate = b.PreferredBookingDate,
            Amount = b.Amount,
            PickupLocation = string.IsNullOrWhiteSpace(b.PickupLocation) ? (b.Origin ?? string.Empty) : b.PickupLocation,
            DropLocation = string.IsNullOrWhiteSpace(b.DropLocation) ? (b.Destination ?? string.Empty) : b.DropLocation,
            LoadDescription = b.LoadDescription,
            ApproximateQuantity = b.ApproximateQuantity,
            AdditionalInstructions = b.AdditionalInstructions ?? b.Notes,
            Origin = b.Origin,
            Destination = b.Destination,
            Notes = b.Notes,
            BookingStatus = b.BookingStatus,
            AdminRemarks = b.AdminRemarks,
            CreatedAt = b.CreatedAt,
            UpdatedAt = b.UpdatedAt,
            CompletedAt = b.CompletedAt,
            VerifiedAt = b.VerifiedAt,
            HasStamp = b.LoyaltyStamp != null,
            StampEarnedDate = b.LoyaltyStamp?.EarnedDate
        };
    }

    public static AdminBookingDto MapAdminBooking(Booking b)
    {
        return new AdminBookingDto
        {
            BookingId = b.BookingId,
            BookingNumber = b.BookingNumber,
            CustomerId = b.CustomerId,
            CustomerCode = b.Customer.CustomerCode,
            CustomerName = b.Customer.FullName,
            CustomerMobile = b.Customer.User.PhoneNumber ?? string.Empty,
            BookingDate = b.BookingDate,
            PreferredBookingDate = b.PreferredBookingDate,
            Amount = b.Amount,
            PickupLocation = string.IsNullOrWhiteSpace(b.PickupLocation) ? (b.Origin ?? string.Empty) : b.PickupLocation,
            DropLocation = string.IsNullOrWhiteSpace(b.DropLocation) ? (b.Destination ?? string.Empty) : b.DropLocation,
            LoadDescription = b.LoadDescription,
            ApproximateQuantity = b.ApproximateQuantity,
            AdditionalInstructions = b.AdditionalInstructions ?? b.Notes,
            Origin = b.Origin,
            Destination = b.Destination,
            Notes = b.Notes,
            BookingStatus = b.BookingStatus,
            AdminRemarks = b.AdminRemarks,
            IsEligibleForStamp = b.IsEligibleForStamp,
            CreatedAt = b.CreatedAt,
            UpdatedAt = b.UpdatedAt,
            CompletedAt = b.CompletedAt,
            VerifiedAt = b.VerifiedAt,
            VerifiedByAdminName = b.VerifiedByAdmin?.UserName,
            HasStamp = b.LoyaltyStamp != null
        };
    }
}
