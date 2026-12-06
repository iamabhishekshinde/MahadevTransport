using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.Models;

public class CustomerProfile
{
    [Key]
    public int CustomerId { get; set; }

    [Required]
    [MaxLength(450)]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string CustomerCode { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? BusinessName { get; set; }

    [Required]
    [MaxLength(80)]
    public string City { get; set; } = string.Empty;

    [Required]
    [MaxLength(128)]
    public string QRTokenHash { get; set; } = string.Empty;

    [Required]
    [MaxLength(512)]
    public string EncryptedQRToken { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ApplicationUser User { get; set; } = null!;
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
    public ICollection<LoyaltyCard> LoyaltyCards { get; set; } = new List<LoyaltyCard>();
    public ICollection<LoyaltyStamp> LoyaltyStamps { get; set; } = new List<LoyaltyStamp>();
    public ICollection<Reward> Rewards { get; set; } = new List<Reward>();
}
