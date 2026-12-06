using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.Models;

public class LoyaltyStamp
{
    [Key]
    public int StampId { get; set; }

    public int CustomerId { get; set; }

    public int CardId { get; set; }

    public int BookingId { get; set; }

    public DateTime EarnedDate { get; set; } = DateTime.UtcNow;

    [Required]
    [MaxLength(450)]
    public string AwardedByAdminId { get; set; } = string.Empty;

    public CustomerProfile Customer { get; set; } = null!;
    public LoyaltyCard Card { get; set; } = null!;
    public Booking Booking { get; set; } = null!;
    public ApplicationUser AwardedByAdmin { get; set; } = null!;
}
