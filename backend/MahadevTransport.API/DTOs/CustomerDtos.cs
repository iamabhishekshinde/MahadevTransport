using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.DTOs;

public class CustomerProfileDto
{
    public int CustomerId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? BusinessName { get; set; }
    public string City { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string MaskedMobile { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public int StampCount { get; set; }
    public int TargetStamps { get; set; }
    public string RewardStatus { get; set; } = string.Empty;
    public int CycleNumber { get; set; }
}

public class StampSummaryDto
{
    public int StampId { get; set; }
    public int StampNumber { get; set; }
    public int BookingId { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public decimal BookingAmount { get; set; }
    public DateTime EarnedDate { get; set; }
}

public class RewardSummaryDto
{
    public int RewardId { get; set; }
    public int CardId { get; set; }
    public int CycleNumber { get; set; }
    public decimal RewardAmount { get; set; }
    public string RewardStatus { get; set; } = string.Empty;
    public DateTime UnlockedDate { get; set; }
    public DateTime? RedeemedDate { get; set; }
}

public class LoyaltyCardDto
{
    public int CardId { get; set; }
    public int CycleNumber { get; set; }
    public int StampCount { get; set; }
    public int TargetStamps { get; set; }
    public string RewardStatus { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public List<StampSummaryDto> Stamps { get; set; } = new();
    public RewardSummaryDto? Reward { get; set; }
}

public class CustomerLoyaltyResponse
{
    public string CustomerCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public LoyaltyCardDto ActiveCard { get; set; } = null!;
    public List<LoyaltyCardDto> PastCards { get; set; } = new();
    public RewardSummaryDto? AvailableReward { get; set; }
    public List<RewardSummaryDto> RewardHistory { get; set; } = new();
}

public class CustomerQrResponse
{
    public string CustomerCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string QrUrl { get; set; } = string.Empty;
    public string QrImageBase64 { get; set; } = string.Empty;
}

public class CreateCustomerBookingRequest
{
    [Required(ErrorMessage = "Pickup Location is required.")]
    [MaxLength(200)]
    public string PickupLocation { get; set; } = string.Empty;

    [Required(ErrorMessage = "Drop Location is required.")]
    [MaxLength(200)]
    public string DropLocation { get; set; } = string.Empty;

    [Required(ErrorMessage = "Transport / Load Description is required.")]
    [MaxLength(300)]
    public string LoadDescription { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? ApproximateQuantity { get; set; }

    [Required(ErrorMessage = "Preferred Booking Date is required.")]
    public DateTime? PreferredBookingDate { get; set; }

    [MaxLength(500)]
    public string? AdditionalInstructions { get; set; }
}

public class CustomerBookingDto
{
    public int BookingId { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public DateTime BookingDate { get; set; }
    public DateTime PreferredBookingDate { get; set; }
    public decimal Amount { get; set; }
    public string PickupLocation { get; set; } = string.Empty;
    public string DropLocation { get; set; } = string.Empty;
    public string LoadDescription { get; set; } = string.Empty;
    public string? ApproximateQuantity { get; set; }
    public string? AdditionalInstructions { get; set; }
    public string? Origin { get; set; }
    public string? Destination { get; set; }
    public string? Notes { get; set; }
    public string BookingStatus { get; set; } = string.Empty;
    public string? AdminRemarks { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? VerifiedAt { get; set; }
    public bool HasStamp { get; set; }
    public DateTime? StampEarnedDate { get; set; }
}
