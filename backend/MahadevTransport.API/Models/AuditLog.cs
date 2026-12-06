using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.Models;

public class AuditLog
{
    [Key]
    public int AuditLogId { get; set; }

    [MaxLength(450)]
    public string? AdminUserId { get; set; }

    [Required]
    [MaxLength(80)]
    public string Action { get; set; } = string.Empty;

    [Required]
    [MaxLength(60)]
    public string EntityType { get; set; } = string.Empty;

    [Required]
    [MaxLength(60)]
    public string EntityId { get; set; } = string.Empty;

    [Required]
    [MaxLength(1000)]
    public string Details { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ApplicationUser? AdminUser { get; set; }
}
