namespace MahadevTransport.API.Models;

public static class AppRoles
{
    public const string Admin = "Admin";
    public const string Customer = "Customer";
}

public static class BookingStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string InProgress = "In Progress";
    public const string Completed = "Completed";
    public const string Rejected = "Rejected";
    public const string Cancelled = "Cancelled";

    public static readonly HashSet<string> All = new(StringComparer.OrdinalIgnoreCase)
    {
        Pending, Approved, InProgress, "InProgress", "InTransit", Completed, Rejected, Cancelled
    };

    public static string? Normalize(string? status)
    {
        if (string.IsNullOrWhiteSpace(status)) return null;
        var trimmed = status.Trim();
        if (trimmed.Equals(Pending, StringComparison.OrdinalIgnoreCase)) return Pending;
        if (trimmed.Equals(Approved, StringComparison.OrdinalIgnoreCase)) return Approved;
        if (trimmed.Equals(InProgress, StringComparison.OrdinalIgnoreCase) ||
            trimmed.Equals("InProgress", StringComparison.OrdinalIgnoreCase) ||
            trimmed.Equals("InTransit", StringComparison.OrdinalIgnoreCase))
        {
            return InProgress;
        }
        if (trimmed.Equals(Completed, StringComparison.OrdinalIgnoreCase)) return Completed;
        if (trimmed.Equals(Rejected, StringComparison.OrdinalIgnoreCase)) return Rejected;
        if (trimmed.Equals(Cancelled, StringComparison.OrdinalIgnoreCase)) return Cancelled;
        return null;
    }
}

public static class CardRewardStatuses
{
    public const string InProgress = "InProgress";
    public const string Unlocked = "Unlocked";
    public const string Redeemed = "Redeemed";
}

public static class RewardStatuses
{
    public const string Available = "Available";
    public const string Redeemed = "Redeemed";
}
