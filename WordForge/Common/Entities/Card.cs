namespace WordForge.Common.Entities
{

    public class Card
    {
        // Унікальний ID картки
        public Guid Id { get; set; }

        // ID колоди, до якої належить картка (посилання на Deck.Id)
        public Guid DeckId { get; set; }

        public string Term { get; set; } = string.Empty;

        public string Translation { get; set; } = string.Empty;

        public string? Transcription { get; set; }

        // Необов'язкове речення-приклад у контексті
        public string? ExampleSentence { get; set; }

        public DateTimeOffset CreatedAt { get; set; }
    }
}
