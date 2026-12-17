namespace VelocityWeb.Services.Helper                           // Same namespace as ReportHelper
{
    // Converts a decimal amount to words in the Bangladeshi system (Crore / Lakh / Thousand).
    // If your project already has a number-to-words helper, use it and delete this file.
    public static class AmountInWordsHelper
    {
        private static readonly string[] Ones =                 // Words for 0..19
        {
            "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
            "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
        };

        private static readonly string[] Tens =                 // Words for multiples of ten
        {
            "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
        };

        public static string ToTaka(decimal amount)
        {
            amount = Math.Abs(amount);                          // Words never carry a sign
            long taka = (long)Math.Floor(amount);               // Whole taka part
            int paisa = (int)Math.Round((amount - taka) * 100); // Paisa part (0..100 after rounding)
            if (paisa == 100) { taka++; paisa = 0; }            // 99.999 -> 100 taka, 0 paisa

            if (taka == 0 && paisa == 0) return "Zero Taka Only";   // Nothing to spell

            string words = taka > 0 ? Spell(taka) + " Taka" : "";   // e.g. "Ten Thousand Taka"
            if (paisa > 0)                                          // Append paisa when present
                words += (taka > 0 ? " and " : "") + Spell(paisa) + " Paisa";

            return words + " Only";                                 // e.g. "Ten Thousand Taka Only"
        }

        private static string Spell(long n)                     // Spells any positive whole number
        {
            var parts = new List<string>();                     // Collects the pieces in order
            if (n >= 10000000) { parts.Add(Spell(n / 10000000) + " Crore"); n %= 10000000; }   // 1,00,00,000
            if (n >= 100000) { parts.Add(Below100(n / 100000) + " Lakh"); n %= 100000; }       // 1,00,000
            if (n >= 1000) { parts.Add(Below100(n / 1000) + " Thousand"); n %= 1000; }         // 1,000
            if (n >= 100) { parts.Add(Ones[n / 100] + " Hundred"); n %= 100; }                 // 100
            if (n > 0) parts.Add(Below100(n));                                                 // 1..99
            return string.Join(" ", parts);                     // Join with single spaces
        }

        private static string Below100(long n) =>               // Spells 1..99
            n < 20 ? Ones[n] : Tens[n / 10] + (n % 10 > 0 ? " " + Ones[n % 10] : "");
    }
}
