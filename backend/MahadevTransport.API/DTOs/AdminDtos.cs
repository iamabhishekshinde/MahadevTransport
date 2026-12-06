using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.DTOs;

public class AdminDashboardDto
{
    public int TotalCustomers { get; set; }
    public int TotalBookings { get; set; }
    public int CompletedBookings { get; set; }
    public int TotalStamps { get; set; }
    public int AvailableRewards { get; set; }
    public int RedeemedRewards { get; set; }
    public int PendingPasswordResets { get; set; }
    public List<AdminBookingDto> RecentBookings { get; set; } = new();
    public List<AuditLogDto> RecentAuditLogs { get; set; } = new();
}

public class AdminCustomerListItemDto
{
    public int CustomerId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? BusinessName { get; set; }
    public string City { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public int CurrentStampCount { get; set; }
    public int TargetStamps { get; set; }
    public string CurrentRewardStatus { get; set; } = string.Empty;
    public int CycleNumber { get; set; }
    public int TotalBookings { get; set; }
    public int AvailableRewardsCount { get; set; }
    public int RedeemedRewardsCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AdminCustomerDetailDto
{
    public CustomerProfileDto Profile { get; set; } = null!;
    public CustomerQrResponse Qr { get; set; } = null!;
    public LoyaltyCardDto ActiveCard { get; set; } = null!;
    public List<LoyaltyCardDto> PastCards { get; set; } = new();
    public List<AdminBookingDto> Bookings { get; set; } = new();
    public List<AdminRewardDto> Rewards { get; set; } = new();
}

public class CreateBookingRequest
{
    [Required]
    public int CustomerId { get; set; }

    [MaxLength(40)]
    public string? BookingNumber { get; set; }

    public DateTime? BookingDate { get; set; }

    [Range(0, 100000000, ErrorMessage = "Amount cannot be negative.")]
    public decimal Amount { get; set; }

    [MaxLength(200)]
    public string? PickupLocation { get; set; }

    [MaxLength(200)]
    public string? DropLocation { get; set; }

    [MaxLength(300)]
    public string? LoadDescription { get; set; }

    [MaxLength(100)]
    public string? ApproximateQuantity { get; set; }

    public DateTime? PreferredBookingDate { get; set; }

    [MaxLength(500)]
    public string? AdditionalInstructions { get; set; }

    [MaxLength(120)]
    public string? Origin { get; set; }

    [MaxLength(120)]
    public string? Destination { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }

    public string? InitialStatus { get; set; }
}

public class ApproveRejectBookingRequest
{
    [MaxLength(500)]
    public string? AdminRemarks { get; set; }

    [Range(0, 100000000)]
    public decimal? Amount { get; set; }
}

public class UpdateBookingStatusRequest
{
    [Required]
    public string Status { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? AdminRemarks { get; set; }

    [Range(0, 100000000)]
    public decimal? Amount { get; set; }

    public bool? IsEligibleForStamp { get; set; }
}

public class VerifyBookingRequest
{
    public int? CustomerId { get; set; }

    [Range(0, 100000000)]
    public decimal? Amount { get; set; }

    [MaxLength(500)]
    public string? AdminRemarks { get; set; }
}

public class AdminBookingDto
{
    public int BookingId { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public int CustomerId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerMobile { get; set; } = string.Empty;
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
    public bool IsEligibleForStamp { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? VerifiedAt { get; set; }
    public string? VerifiedByAdminName { get; set; }
    public bool HasStamp { get; set; }
}

public class VerifyBookingResponse
{
    public int BookingId { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public int PreviousStampCount { get; set; }
    public int NewStampCount { get; set; }
    public int TargetStamps { get; set; }
    public bool RewardUnlocked { get; set; }
    public int? RewardId { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class AdminStampDto
{
    public int StampId { get; set; }
    public int CustomerId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerMobile { get; set; } = string.Empty;
    public int CardId { get; set; }
    public int CycleNumber { get; set; }
    public int BookingId { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public decimal BookingAmount { get; set; }
    public DateTime EarnedDate { get; set; }
    public string AwardedByAdminName { get; set; } = string.Empty;
    public bool CanReverse { get; set; }
}

public class ReverseStampRequest
{
    [Required(ErrorMessage = "A correction reason is required.")]
    [MaxLength(400)]
    public string Reason { get; set; } = string.Empty;

    public string NewBookingStatus { get; set; } = "Pending";
}

public class AdminRewardDto
{
    public int RewardId { get; set; }
    public int CustomerId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerMobile { get; set; } = string.Empty;
    public int CardId { get; set; }
    public int CycleNumber { get; set; }
    public decimal RewardAmount { get; set; }
    public string RewardStatus { get; set; } = string.Empty;
    public DateTime UnlockedDate { get; set; }
    public DateTime? RedeemedDate { get; set; }
    public string? RedeemedByAdminName { get; set; }
}

public class CreateAdminRequest
{
    [Required]
    [MaxLength(60)]
    public string Username { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8, ErrorMessage = "Admin password must be at least 8 characters.")]
    public string Password { get; set; } = string.Empty;

    [Required]
    [Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class AdminResetPasswordRequest
{
    [Required]
    [MinLength(6, ErrorMessage = "New password must be at least 6 characters.")]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    [Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class PasswordResetRequestDto
{
    public int RequestId { get; set; }
    public int CustomerId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime RequestedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
}

public class AuditLogDto
{
    public int AuditLogId { get; set; }
    public string AdminUserName { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
