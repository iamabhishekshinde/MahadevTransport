using MahadevTransport.API.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace MahadevTransport.API.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<CustomerProfile> CustomerProfiles => Set<CustomerProfile>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<LoyaltyCard> LoyaltyCards => Set<LoyaltyCard>();
    public DbSet<LoyaltyStamp> LoyaltyStamps => Set<LoyaltyStamp>();
    public DbSet<Reward> Rewards => Set<Reward>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<PasswordResetRequest> PasswordResetRequests => Set<PasswordResetRequest>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>(entity =>
        {
            entity.HasIndex(u => u.PhoneNumber)
                .IsUnique()
                .HasFilter(Database.IsSqlServer() ? "[PhoneNumber] IS NOT NULL" : "\"PhoneNumber\" IS NOT NULL");
        });

        builder.Entity<CustomerProfile>(entity =>
        {
            entity.HasIndex(c => c.UserId).IsUnique();
            entity.HasIndex(c => c.CustomerCode).IsUnique();
            entity.HasIndex(c => c.QRTokenHash).IsUnique();

            entity.HasOne(c => c.User)
                .WithOne(u => u.CustomerProfile)
                .HasForeignKey<CustomerProfile>(c => c.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Booking>(entity =>
        {
            entity.HasIndex(b => b.BookingNumber).IsUnique();
            entity.HasIndex(b => b.BookingStatus);
            entity.HasIndex(b => b.PreferredBookingDate);

            entity.HasOne(b => b.Customer)
                .WithMany(c => c.Bookings)
                .HasForeignKey(b => b.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(b => b.VerifiedByAdmin)
                .WithMany()
                .HasForeignKey(b => b.VerifiedByAdminId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<LoyaltyCard>(entity =>
        {
            entity.HasIndex(lc => lc.CustomerId)
                .IsUnique()
                .HasFilter(Database.IsSqlServer() ? "[IsActive] = 1" : "\"IsActive\" = 1");

            entity.HasIndex(lc => new { lc.CustomerId, lc.CycleNumber }).IsUnique();

            entity.HasOne(lc => lc.Customer)
                .WithMany(c => c.LoyaltyCards)
                .HasForeignKey(lc => lc.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<LoyaltyStamp>(entity =>
        {
            // Prevents duplicate stamp awards for the same booking at the database level
            entity.HasIndex(ls => ls.BookingId).IsUnique();

            entity.HasOne(ls => ls.Customer)
                .WithMany(c => c.LoyaltyStamps)
                .HasForeignKey(ls => ls.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(ls => ls.Card)
                .WithMany(lc => lc.Stamps)
                .HasForeignKey(ls => ls.CardId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(ls => ls.Booking)
                .WithOne(b => b.LoyaltyStamp)
                .HasForeignKey<LoyaltyStamp>(ls => ls.BookingId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(ls => ls.AwardedByAdmin)
                .WithMany()
                .HasForeignKey(ls => ls.AwardedByAdminId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Reward>(entity =>
        {
            // One reward per 10-stamp card cycle
            entity.HasIndex(r => r.CardId).IsUnique();

            entity.HasOne(r => r.Customer)
                .WithMany(c => c.Rewards)
                .HasForeignKey(r => r.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(r => r.Card)
                .WithOne(lc => lc.Reward)
                .HasForeignKey<Reward>(r => r.CardId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(r => r.RedeemedByAdmin)
                .WithMany()
                .HasForeignKey(r => r.RedeemedByAdminId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<AuditLog>(entity =>
        {
            entity.HasOne(a => a.AdminUser)
                .WithMany()
                .HasForeignKey(a => a.AdminUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<PasswordResetRequest>(entity =>
        {
            entity.HasOne(p => p.Customer)
                .WithMany()
                .HasForeignKey(p => p.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(p => p.ResolvedByAdmin)
                .WithMany()
                .HasForeignKey(p => p.ResolvedByAdminId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
