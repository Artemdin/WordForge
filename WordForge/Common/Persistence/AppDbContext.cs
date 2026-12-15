using Microsoft.EntityFrameworkCore;
using WordForge.Common.Entities;

namespace WordForge.Common.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options){}

    public DbSet<User> Users => Set<User>();
    public DbSet<Deck> Decks => Set<Deck>();
    public DbSet<Card> Cards => Set<Card>();
    public DbSet<CardProgress> CardProgresses => Set<CardProgress>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User -> Decks (один користувач має багато колод)
        modelBuilder.Entity<Deck>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(d => d.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Deck -> Cards (одна колода містить багато карток)
        modelBuilder.Entity<Card>()
            .HasOne<Deck>()
            .WithMany()
            .HasForeignKey(c => c.DeckId)
            .OnDelete(DeleteBehavior.Cascade);

        // User -> CardProgress (прогрес належить користувачу)
        modelBuilder.Entity<CardProgress>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(p => p.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Card -> CardProgress (прогрес прив'язаний до картки)
        modelBuilder.Entity<CardProgress>()
            .HasOne<Card>()
            .WithMany()
            .HasForeignKey(p => p.CardId)
            .OnDelete(DeleteBehavior.Cascade);

        // Один запис прогресу на пару (UserId + CardId)
        modelBuilder.Entity<CardProgress>()
            .HasIndex(p => new { p.UserId, p.CardId })
            .IsUnique();
    }
}