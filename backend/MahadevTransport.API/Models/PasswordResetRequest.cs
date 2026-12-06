using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.Models;

public class PasswordResetRequest
{
    [Key]
    public int RequestId { get; set; }

    public int CustomerId { get; set; }

    [Required]
    [MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string Status { get; set; } = "Pending";

    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ResolvedAt { get; set; }

    [MaxLength(450)]
    public string? ResolvedByAdminId { get; set; }

    public CustomerProfile Customer { get; set; } = null!;
    public ApplicationUser? ResolvedByAdmin { get; set; }
}
