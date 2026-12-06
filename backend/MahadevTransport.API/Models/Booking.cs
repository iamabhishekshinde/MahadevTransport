using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MahadevTransport.API.Models;

public class Booking
{
    [Key]
    public int BookingId { get; set; }

    [Required]
    [MaxLength(40)]
    public string BookingNumber { get; set; } = string.Empty;

    public int CustomerId { get; set; }

    public DateTime BookingDate { get; set; } = DateTime.UtcNow;

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    [MaxLength(200)]
    public string PickupLocation { get; set; } = string.Empty;

    [MaxLength(200)]
    public string DropLocation { get; set; } = string.Empty;

    [MaxLength(300)]
    public string LoadDescription { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? ApproximateQuantity { get; set; }

    public DateTime PreferredBookingDate { get; set; } = DateTime.UtcNow;

    [MaxLength(500)]
    public string? AdditionalInstructions { get; set; }

    [MaxLength(120)]
    public string? Origin { get; set; }

    [MaxLength(120)]
    public string? Destination { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }

    [Required]
    [MaxLength(30)]
    public string BookingStatus { get; set; } = BookingStatuses.Pending;

    [MaxLength(500)]
    public string? AdminRemarks { get; set; }

    public bool IsEligibleForStamp { get; set; } = true;

    public DateTime? CompletedAt { get; set; }

    [MaxLength(450)]
    public string? VerifiedByAdminId { get; set; }

    public DateTime? VerifiedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public CustomerProfile Customer { get; set; } = null!;
    public ApplicationUser? VerifiedByAdmin { get; set; }
    public LoyaltyStamp? LoyaltyStamp { get; set; }
}
