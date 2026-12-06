using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MahadevTransport.API.Models;

public class Reward
{
    [Key]
    public int RewardId { get; set; }

    public int CustomerId { get; set; }

    public int CardId { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal RewardAmount { get; set; } = 500m;

    [Required]
    [MaxLength(30)]
    public string RewardStatus { get; set; } = RewardStatuses.Available;

    public DateTime UnlockedDate { get; set; } = DateTime.UtcNow;

    public DateTime? RedeemedDate { get; set; }

    [MaxLength(450)]
    public string? RedeemedByAdminId { get; set; }

    public CustomerProfile Customer { get; set; } = null!;
    public LoyaltyCard Card { get; set; } = null!;
    public ApplicationUser? RedeemedByAdmin { get; set; }
}
