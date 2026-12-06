using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.WebUtilities;
using QRCoder;

namespace MahadevTransport.API.Services;

public interface IQrCodeService
{
    (string RawToken, string TokenHash, string EncryptedToken) GenerateCustomerQrToken();
    string HashToken(string rawToken);
    string DecryptToken(string encryptedToken);
    string BuildCustomerQrUrl(string rawToken);
    string GenerateQrPngBase64(string content);
    string ExtractTokenFromInput(string input);
}

public class QrCodeService : IQrCodeService
{
    private readonly IDataProtector _protector;
    private readonly string _publicBaseUrl;

    public QrCodeService(IDataProtectionProvider dataProtectionProvider, IConfiguration configuration)
    {
        _protector = dataProtectionProvider.CreateProtector("MahadevTransport.CustomerQrToken.v1");
        _publicBaseUrl = (configuration["App:PublicBaseUrl"] ?? "https://mahadevtransport.in").TrimEnd('/');
    }

    public (string RawToken, string TokenHash, string EncryptedToken) GenerateCustomerQrToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(32);
        var rawToken = WebEncoders.Base64UrlEncode(bytes);
        var tokenHash = HashToken(rawToken);
        var encryptedToken = _protector.Protect(rawToken);
        return (rawToken, tokenHash, encryptedToken);
    }

    public string HashToken(string rawToken)
    {
        var bytes = Encoding.UTF8.GetBytes(rawToken.Trim());
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash);
    }

    public string DecryptToken(string encryptedToken)
    {
        return _protector.Unprotect(encryptedToken);
    }

    public string BuildCustomerQrUrl(string rawToken)
    {
        return $"{_publicBaseUrl}/c/{rawToken}";
    }

    public string GenerateQrPngBase64(string content)
    {
        using var qrGenerator = new QRCodeGenerator();
        using var qrData = qrGenerator.CreateQrCode(content, QRCodeGenerator.ECCLevel.Q);
        using var qrCode = new PngByteQRCode(qrData);
        var pngBytes = qrCode.GetGraphic(10);
        return $"data:image/png;base64,{Convert.ToBase64String(pngBytes)}";
    }

    public string ExtractTokenFromInput(string input)
    {
        var trimmed = input.Trim();
        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
            if (segments.Length >= 2 && segments[^2].Equals("c", StringComparison.OrdinalIgnoreCase))
            {
                return segments[^1];
            }
            if (segments.Length >= 1)
            {
                return segments[^1];
            }
        }

        const string marker = "/c/";
        var idx = trimmed.LastIndexOf(marker, StringComparison.OrdinalIgnoreCase);
        if (idx >= 0)
        {
            return trimmed[(idx + marker.Length)..].Trim('/');
        }

        return trimmed;
    }
}
