using System.Net;
using System.Net.Http.Json;
using MahadevTransport.API.DTOs;
using Microsoft.AspNetCore.Mvc.Testing;

namespace MahadevTransport.Tests;

public class LoyaltySystemTests
{
    private static HttpClient CreateClientWithCookies(CustomWebApplicationFactory factory)
    {
        return factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
    }

    private static async Task<AuthUserResponse> RegisterCustomerAsync(
        HttpClient client,
        string name,
        string mobile,
        string city = "Pune")
    {
        var resp = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequest
        {
            FullName = name,
            MobileNumber = mobile,
            BusinessName = $"{name} Logistics",
            City = city,
            Password = "Password123",
            ConfirmPassword = "Password123"
        });
        resp.EnsureSuccessStatusCode();
        return (await resp.Content.ReadFromJsonAsync<AuthUserResponse>())!;
    }

    private static async Task LoginAdminAsync(HttpClient client)
    {
        var resp = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Identifier = "admin",
            Password = "MahadevAdmin@2026",
            Portal = "Admin"
        });
        resp.EnsureSuccessStatusCode();
    }

    private static async Task CompleteAndVerifyAsync(HttpClient adminClient, int bookingId, decimal? amount = null)
    {
        var completeResp = await adminClient.PutAsJsonAsync($"/api/admin/bookings/{bookingId}/status",
            new UpdateBookingStatusRequest
            {
                Status = "Completed",
                Amount = amount ?? 2500m
            });
        completeResp.EnsureSuccessStatusCode();

        var verifyResp = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{bookingId}/verify",
            new VerifyBookingRequest());
        verifyResp.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task CustomerBookingWorkflow_EndToEnd_AwardsOneStamp_AndEnforcesPermissions()
    {
        using var factory = new CustomWebApplicationFactory();
        var cust1Client = CreateClientWithCookies(factory);
        var cust2Client = CreateClientWithCookies(factory);
        var adminClient = CreateClientWithCookies(factory);

        await RegisterCustomerAsync(cust1Client, "Rakesh Patil", "9876543210");
        await RegisterCustomerAsync(cust2Client, "Suresh Verma", "9876500001");
        await LoginAdminAsync(adminClient);

        // 1. Customer submits a booking request
        var submitResp = await cust1Client.PostAsJsonAsync("/api/customer/bookings", new CreateCustomerBookingRequest
        {
            PickupLocation = "Chakan MIDC, Pune",
            DropLocation = "Bhiwandi Hub, Mumbai",
            LoadDescription = "Steel Pipes",
            ApproximateQuantity = "3 Tons",
            PreferredBookingDate = DateTime.UtcNow.Date.AddDays(1),
            AdditionalInstructions = "Call before arrival"
        });
        Assert.Equal(HttpStatusCode.Created, submitResp.StatusCode);
        var createdBooking = (await submitResp.Content.ReadFromJsonAsync<CustomerBookingDto>())!;
        Assert.Equal("Pending", createdBooking.BookingStatus);
        Assert.False(createdBooking.HasStamp);

        // 2. Customer sees booking in My Bookings and details
        var myBookings = await cust1Client.GetFromJsonAsync<List<CustomerBookingDto>>("/api/customer/bookings");
        Assert.Single(myBookings!, b => b.BookingId == createdBooking.BookingId);

        var myDetail = await cust1Client.GetFromJsonAsync<CustomerBookingDto>($"/api/customer/bookings/{createdBooking.BookingId}");
        Assert.Equal("Chakan MIDC, Pune", myDetail!.PickupLocation);

        // 11. Customer 2 cannot access Customer 1's booking
        var idorResp = await cust2Client.GetAsync($"/api/customer/bookings/{createdBooking.BookingId}");
        Assert.Equal(HttpStatusCode.Forbidden, idorResp.StatusCode);

        // 12. Customer cannot approve, update status, or verify/award stamps
        Assert.Equal(HttpStatusCode.Forbidden,
            (await cust1Client.PutAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/approve", new ApproveRejectBookingRequest())).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await cust1Client.PostAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/verify", new VerifyBookingRequest())).StatusCode);

        // 3. Admin sees new pending booking
        var pendingList = await adminClient.GetFromJsonAsync<List<AdminBookingDto>>("/api/admin/bookings?status=Pending");
        Assert.Contains(pendingList!, b => b.BookingId == createdBooking.BookingId);

        // Pending booking cannot earn a stamp
        var verifyPending = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/verify", new VerifyBookingRequest());
        Assert.Equal(HttpStatusCode.BadRequest, verifyPending.StatusCode);

        // 4. Admin approves booking with remarks
        var approveResp = await adminClient.PutAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/approve",
            new ApproveRejectBookingRequest { AdminRemarks = "Vehicle MH12AB1234 assigned", Amount = 4500m });
        approveResp.EnsureSuccessStatusCode();
        var approved = (await approveResp.Content.ReadFromJsonAsync<AdminBookingDto>())!;
        Assert.Equal("Approved", approved.BookingStatus);

        // Approved booking cannot earn a stamp yet
        Assert.Equal(HttpStatusCode.BadRequest,
            (await adminClient.PostAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/verify", new VerifyBookingRequest())).StatusCode);

        // 5. Admin marks booking In Progress
        var inProgressResp = await adminClient.PutAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/status",
            new UpdateBookingStatusRequest { Status = "In Progress" });
        inProgressResp.EnsureSuccessStatusCode();

        // In Progress booking cannot earn a stamp yet
        Assert.Equal(HttpStatusCode.BadRequest,
            (await adminClient.PostAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/verify", new VerifyBookingRequest())).StatusCode);

        // 6. Admin marks booking Completed (does NOT award stamp automatically)
        var completeResp = await adminClient.PutAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/status",
            new UpdateBookingStatusRequest { Status = "Completed" });
        completeResp.EnsureSuccessStatusCode();

        var cardBeforeVerify = await cust1Client.GetFromJsonAsync<CustomerLoyaltyResponse>("/api/customer/loyalty-card");
        Assert.Equal(0, cardBeforeVerify!.ActiveCard.StampCount);

        // 7. Admin verifies eligible completed booking and awards 1 stamp
        var verifyResp = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/verify", new VerifyBookingRequest());
        verifyResp.EnsureSuccessStatusCode();
        var verified = (await verifyResp.Content.ReadFromJsonAsync<VerifyBookingResponse>())!;
        Assert.Equal(1, verified.NewStampCount);

        // 8. Customer sees updated stamp card and admin remarks
        var cardAfterVerify = await cust1Client.GetFromJsonAsync<CustomerLoyaltyResponse>("/api/customer/loyalty-card");
        Assert.Equal(1, cardAfterVerify!.ActiveCard.StampCount);

        var updatedBooking = await cust1Client.GetFromJsonAsync<CustomerBookingDto>($"/api/customer/bookings/{createdBooking.BookingId}");
        Assert.True(updatedBooking!.HasStamp);
        Assert.Equal("Vehicle MH12AB1234 assigned", updatedBooking.AdminRemarks);

        // 9. Same booking cannot earn a second stamp
        var secondVerify = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{createdBooking.BookingId}/verify", new VerifyBookingRequest());
        Assert.Equal(HttpStatusCode.BadRequest, secondVerify.StatusCode);
        var errorPayload = await secondVerify.Content.ReadAsStringAsync();
        Assert.Contains("This booking has already been used to award a loyalty stamp.", errorPayload);
    }

    [Fact]
    public async Task TwoCustomers_AreIsolated_AndHaveUniqueQrCodes()
    {
        using var factory = new CustomWebApplicationFactory();
        var customer1Client = CreateClientWithCookies(factory);
        var customer2Client = CreateClientWithCookies(factory);

        var c1 = await RegisterCustomerAsync(customer1Client, "Rakesh Patil", "9876543210");
        var c2 = await RegisterCustomerAsync(customer2Client, "Suresh Verma", "9876500001");

        Assert.NotEqual(c1.CustomerCode, c2.CustomerCode);

        var qr1 = await customer1Client.GetFromJsonAsync<CustomerQrResponse>("/api/customer/qr");
        var qr2 = await customer2Client.GetFromJsonAsync<CustomerQrResponse>("/api/customer/qr");
        Assert.NotNull(qr1);
        Assert.NotNull(qr2);
        Assert.NotEqual(qr1!.QrUrl, qr2!.QrUrl);
        Assert.StartsWith("data:image/png;base64,", qr1.QrImageBase64);

        var token2 = qr2.QrUrl.Split("/c/").Last();
        var verifyResp = await customer1Client.GetAsync($"/api/customer/qr-verify/{token2}");
        Assert.Equal(HttpStatusCode.Forbidden, verifyResp.StatusCode);

        var adminResp = await customer1Client.GetAsync("/api/admin/customers");
        Assert.Equal(HttpStatusCode.Forbidden, adminResp.StatusCode);
    }

    [Fact]
    public async Task RejectedAndCancelledBookings_CannotEarnStamps()
    {
        using var factory = new CustomWebApplicationFactory();
        var custClient = CreateClientWithCookies(factory);
        var adminClient = CreateClientWithCookies(factory);

        await RegisterCustomerAsync(custClient, "Mahesh Kale", "9822223333");
        await LoginAdminAsync(adminClient);

        // Rejected booking
        var req1 = await custClient.PostAsJsonAsync("/api/customer/bookings", new CreateCustomerBookingRequest
        {
            PickupLocation = "Pune",
            DropLocation = "Nashik",
            LoadDescription = "Boxes",
            PreferredBookingDate = DateTime.UtcNow.Date
        });
        req1.EnsureSuccessStatusCode();
        var b1 = (await req1.Content.ReadFromJsonAsync<CustomerBookingDto>())!;

        var rejectResp = await adminClient.PutAsJsonAsync($"/api/admin/bookings/{b1.BookingId}/reject",
            new ApproveRejectBookingRequest { AdminRemarks = "Out of service area" });
        rejectResp.EnsureSuccessStatusCode();

        var verifyRejected = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{b1.BookingId}/verify", new VerifyBookingRequest());
        Assert.Equal(HttpStatusCode.BadRequest, verifyRejected.StatusCode);

        // Cancelled booking
        var req2 = await custClient.PostAsJsonAsync("/api/customer/bookings", new CreateCustomerBookingRequest
        {
            PickupLocation = "Pune",
            DropLocation = "Nagpur",
            LoadDescription = "Machinery",
            PreferredBookingDate = DateTime.UtcNow.Date
        });
        req2.EnsureSuccessStatusCode();
        var b2 = (await req2.Content.ReadFromJsonAsync<CustomerBookingDto>())!;

        (await adminClient.PutAsJsonAsync($"/api/admin/bookings/{b2.BookingId}/approve", new ApproveRejectBookingRequest())).EnsureSuccessStatusCode();
        (await adminClient.PutAsJsonAsync($"/api/admin/bookings/{b2.BookingId}/status", new UpdateBookingStatusRequest { Status = "Cancelled" })).EnsureSuccessStatusCode();

        var verifyCancelled = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{b2.BookingId}/verify", new VerifyBookingRequest());
        Assert.Equal(HttpStatusCode.BadRequest, verifyCancelled.StatusCode);

        var loyalty = await custClient.GetFromJsonAsync<CustomerLoyaltyResponse>("/api/customer/loyalty-card");
        Assert.Equal(0, loyalty!.ActiveCard.StampCount);
    }

    [Fact]
    public async Task TenCompletedBookings_UnlockReward_AndRedemptionStartsNewCycle()
    {
        using var factory = new CustomWebApplicationFactory();
        var custClient = CreateClientWithCookies(factory);
        var adminClient = CreateClientWithCookies(factory);

        var customer = await RegisterCustomerAsync(custClient, "Vikram Deshmukh", "9833334444");
        await LoginAdminAsync(adminClient);

        for (int i = 1; i <= 10; i++)
        {
            var submitResp = await custClient.PostAsJsonAsync("/api/customer/bookings", new CreateCustomerBookingRequest
            {
                PickupLocation = "Pune",
                DropLocation = "Mumbai",
                LoadDescription = $"Shipment #{i}",
                PreferredBookingDate = DateTime.UtcNow.Date.AddDays(i)
            });
            submitResp.EnsureSuccessStatusCode();
            var booking = (await submitResp.Content.ReadFromJsonAsync<CustomerBookingDto>())!;

            (await adminClient.PutAsJsonAsync($"/api/admin/bookings/{booking.BookingId}/approve", new ApproveRejectBookingRequest { Amount = 1000m * i })).EnsureSuccessStatusCode();
            (await adminClient.PutAsJsonAsync($"/api/admin/bookings/{booking.BookingId}/status", new UpdateBookingStatusRequest { Status = "Completed" })).EnsureSuccessStatusCode();

            var verifyResp = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{booking.BookingId}/verify", new VerifyBookingRequest());
            verifyResp.EnsureSuccessStatusCode();
            var verified = (await verifyResp.Content.ReadFromJsonAsync<VerifyBookingResponse>())!;

            Assert.Equal(i - 1, verified.PreviousStampCount);
            Assert.Equal(i, verified.NewStampCount);
            Assert.Equal(i == 10, verified.RewardUnlocked);
        }

        // 11th booking verification blocked until ₹500 reward is redeemed
        var b11Resp = await adminClient.PostAsJsonAsync("/api/admin/bookings", new CreateBookingRequest
        {
            CustomerId = customer.CustomerId!.Value,
            Amount = 2000m,
            PickupLocation = "Pune",
            DropLocation = "Surat",
            LoadDescription = "Shipment #11"
        });
        b11Resp.EnsureSuccessStatusCode();
        var b11 = (await b11Resp.Content.ReadFromJsonAsync<AdminBookingDto>())!;

        (await adminClient.PutAsJsonAsync($"/api/admin/bookings/{b11.BookingId}/status", new UpdateBookingStatusRequest { Status = "Completed" })).EnsureSuccessStatusCode();
        var blockedVerify = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{b11.BookingId}/verify", new VerifyBookingRequest());
        Assert.Equal(HttpStatusCode.BadRequest, blockedVerify.StatusCode);

        var loyaltyBeforeRedeem = await custClient.GetFromJsonAsync<CustomerLoyaltyResponse>("/api/customer/loyalty-card");
        Assert.Equal(10, loyaltyBeforeRedeem!.ActiveCard.StampCount);
        Assert.NotNull(loyaltyBeforeRedeem.AvailableReward);
        Assert.Equal(500m, loyaltyBeforeRedeem.AvailableReward!.RewardAmount);

        // Admin redeems reward -> starts Cycle #2
        var rewardId = loyaltyBeforeRedeem.AvailableReward.RewardId;
        (await adminClient.PutAsync($"/api/admin/rewards/{rewardId}/redeem", null)).EnsureSuccessStatusCode();

        // Now 11th booking can be verified as stamp 1/10 on Cycle #2
        var verify11 = await adminClient.PostAsJsonAsync($"/api/admin/bookings/{b11.BookingId}/verify", new VerifyBookingRequest());
        verify11.EnsureSuccessStatusCode();
        var verified11 = (await verify11.Content.ReadFromJsonAsync<VerifyBookingResponse>())!;
        Assert.Equal(1, verified11.NewStampCount);

        var loyaltyAfterRedeem = await custClient.GetFromJsonAsync<CustomerLoyaltyResponse>("/api/customer/loyalty-card");
        Assert.Equal(2, loyaltyAfterRedeem!.ActiveCard.CycleNumber);
        Assert.Equal(1, loyaltyAfterRedeem.ActiveCard.StampCount);
        Assert.Single(loyaltyAfterRedeem.PastCards);
        Assert.Single(loyaltyAfterRedeem.RewardHistory);
        Assert.Equal("Redeemed", loyaltyAfterRedeem.RewardHistory[0].RewardStatus);
    }

    [Fact]
    public async Task StampReversal_AndAdminAssistedPasswordReset_WorkAndCreateAuditTrail()
    {
        using var factory = new CustomWebApplicationFactory();
        var custClient = CreateClientWithCookies(factory);
        var adminClient = CreateClientWithCookies(factory);

        var customer = await RegisterCustomerAsync(custClient, "Nilesh Pawar", "9844445555");
        await LoginAdminAsync(adminClient);

        var bookingResp = await adminClient.PostAsJsonAsync("/api/admin/bookings", new CreateBookingRequest
        {
            CustomerId = customer.CustomerId!.Value,
            BookingNumber = "BK-REV-01",
            Amount = 4000m,
            PickupLocation = "Pune",
            DropLocation = "Kolhapur",
            LoadDescription = "Goods"
        });
        bookingResp.EnsureSuccessStatusCode();
        var booking = (await bookingResp.Content.ReadFromJsonAsync<AdminBookingDto>())!;

        await CompleteAndVerifyAsync(adminClient, booking.BookingId, 4000m);

        var stamps = await adminClient.GetFromJsonAsync<List<AdminStampDto>>("/api/admin/stamps");
        var stamp = Assert.Single(stamps!);

        var reverseResp = await adminClient.PostAsJsonAsync($"/api/admin/stamps/{stamp.StampId}/reverse", new ReverseStampRequest
        {
            Reason = "Entered wrong booking amount",
            NewBookingStatus = "Pending"
        });
        reverseResp.EnsureSuccessStatusCode();

        var stampsAfter = await adminClient.GetFromJsonAsync<List<AdminStampDto>>("/api/admin/stamps");
        Assert.Empty(stampsAfter!);

        var cardAfter = await custClient.GetFromJsonAsync<CustomerLoyaltyResponse>("/api/customer/loyalty-card");
        Assert.Equal(0, cardAfter!.ActiveCard.StampCount);

        var forgotResp = await custClient.PostAsJsonAsync("/api/auth/forgot-password", new ForgotPasswordRequest
        {
            MobileNumber = "9844445555"
        });
        forgotResp.EnsureSuccessStatusCode();

        var resetRequests = await adminClient.GetFromJsonAsync<List<PasswordResetRequestDto>>("/api/admin/password-resets");
        Assert.Single(resetRequests!, r => r.CustomerId == customer.CustomerId && r.Status == "Pending");

        (await adminClient.PostAsJsonAsync(
            $"/api/admin/customers/{customer.CustomerId}/reset-password",
            new AdminResetPasswordRequest
            {
                NewPassword = "NewPassword123",
                ConfirmPassword = "NewPassword123"
            })).EnsureSuccessStatusCode();

        var newLoginClient = CreateClientWithCookies(factory);
        var loginResp = await newLoginClient.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Identifier = "9844445555",
            Password = "NewPassword123",
            Portal = "Customer"
        });
        loginResp.EnsureSuccessStatusCode();

        var auditLogs = await adminClient.GetFromJsonAsync<List<AuditLogDto>>("/api/admin/audit-logs");
        Assert.Contains(auditLogs!, l => l.Action == "StampReversed");
        Assert.Contains(auditLogs!, l => l.Action == "CustomerPasswordReset");
    }
}
