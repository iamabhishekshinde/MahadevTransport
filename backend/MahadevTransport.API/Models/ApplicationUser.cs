using Microsoft.AspNetCore.Identity;

namespace MahadevTransport.API.Models;

public class ApplicationUser : IdentityUser
{
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public CustomerProfile? CustomerProfile { get; set; }
}
