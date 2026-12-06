using System.ComponentModel.DataAnnotations;

namespace MahadevTransport.API.DTOs;

public class RegisterRequest
{
    [Required(ErrorMessage = "Full Name is required.")]
    [MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Mobile Number is required.")]
    [MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? BusinessName { get; set; }

    [Required(ErrorMessage = "City is required.")]
    [MaxLength(80)]
    public string City { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [MinLength(6, ErrorMessage = "Password must be at least 6 characters.")]
    public string Password { get; set; } = string.Empty;

    [Required(ErrorMessage = "Confirm Password is required.")]
    [Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class LoginRequest
{
    [Required(ErrorMessage = "Login identifier is required.")]
    public string Identifier { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    public string Password { get; set; } = string.Empty;

    /// <summary>
    /// "Customer" or "Admin". Enforces separate portals.
    /// </summary>
    public string Portal { get; set; } = "Customer";
}

public class ForgotPasswordRequest
{
    [Required(ErrorMessage = "Mobile Number is required.")]
    [MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;
}

public class AuthUserResponse
{
    public string UserId { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public int? CustomerId { get; set; }
    public string? CustomerCode { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? MobileNumber { get; set; }
    public string? Email { get; set; }
    public string? UserName { get; set; }
}
