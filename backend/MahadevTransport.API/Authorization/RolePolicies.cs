using MahadevTransport.API.Models;
using Microsoft.AspNetCore.Authorization;

namespace MahadevTransport.API.Authorization;

public static class RolePolicies
{
    public const string RequireAdmin = "RequireAdmin";
    public const string RequireCustomer = "RequireCustomer";

    public static void Configure(AuthorizationOptions options)
    {
        options.AddPolicy(RequireAdmin, policy => policy.RequireRole(AppRoles.Admin));
        options.AddPolicy(RequireCustomer, policy => policy.RequireRole(AppRoles.Customer));
    }
}
