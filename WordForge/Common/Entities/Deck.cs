namespace WordForge.Common.Entities
{
    public class Deck
    {
        public Guid Id { get; set; }

        // ID власника колоди (посилання на User.Id)
        public Guid UserId { get; set; }

        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }

        // Мова оригіналу / яку вивчаємо (наприклад, "en")
        public string SourceLang { get; set; } = string.Empty;

        // Мова перекладу / цільова мова (наприклад, "uk")
        public string TargetLang { get; set; } = string.Empty;

        // Короткий слаг/код для посилання або швидкого поділу колодою
        public string ShareSlug { get; set; } = string.Empty;

        // Чи доступна колода іншим користувачам
        public bool IsPublic { get; set; }

        public DateTimeOffset CreatedAt { get; set; }
    }
}
