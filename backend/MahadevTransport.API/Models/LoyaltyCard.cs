using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.Models;

public class LoyaltyCard
{
    [Key]
    public int CardId { get; set; }

    public int CustomerId { get; set; }

    public int CycleNumber { get; set; } = 1;

    public int StampCount { get; set; } = 0;

    public int TargetStamps { get; set; } = 10;

    [Required]
    [MaxLength(30)]
    public string RewardStatus { get; set; } = CardRewardStatuses.InProgress;

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }

    public CustomerProfile Customer { get; set; } = null!;
    public ICollection<LoyaltyStamp> Stamps { get; set; } = new List<LoyaltyStamp>();
    public Reward? Reward { get; set; }
}
