using FarnaBooking.Application.Common.Interfaces;

namespace FarnaBooking.Infrastructure.Common;

public class DateTimeProvider : IDateTimeProvider
{
    private static readonly TimeZoneInfo DushanbeTz = GetDushanbeTimeZone();

    public DateTime UtcNow => DateTime.UtcNow;

    public string DushanbeToday()
    {
        var dushanbeNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, DushanbeTz);
        return dushanbeNow.ToString("yyyy-MM-dd");
    }

    public int DushanbeMinutesOfDay()
    {
        var dushanbeNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, DushanbeTz);
        return dushanbeNow.Hour * 60 + dushanbeNow.Minute;
    }

    /// <summary>
    /// На Linux часовой пояс называется "Asia/Dushanbe", на Windows — обычно отсутствует.
    /// Пробуем оба варианта и фолбэк на UTC+5.
    /// </summary>
    private static TimeZoneInfo GetDushanbeTimeZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Asia/Dushanbe"); } catch { }
        try { return TimeZoneInfo.FindSystemTimeZoneById("West Asia Standard Time"); } catch { }
        // Фолбэк: UTC+5 без учёта DST
        return TimeZoneInfo.CreateCustomTimeZone(
            "Dushanbe-Fallback", TimeSpan.FromHours(5), "Dushanbe", "Dushanbe");
    }
}
