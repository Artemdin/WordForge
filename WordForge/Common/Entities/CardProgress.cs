namespace WordForge.Common.Entities
{
    public class CardProgress
    {
        public Guid Id { get; set; }

        public Guid UserId { get; set; }

        public Guid CardId { get; set; }
        public int Repetitions { get; set; } 

        public int IntervalDays { get; set; }

        public double EaseFactor { get; set; }

        public DateOnly NextReviewDate { get; set; }

        public DateTimeOffset? LastReviewedAt { get; set; }
    }
}
