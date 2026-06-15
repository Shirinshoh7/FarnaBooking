namespace FarnaBooking.Domain.Entities;

/// <summary>
/// Рабочие часы врача на один день недели.
/// null = врач не работает в этот день.
/// </summary>
public class DayHours
{
    public string Open { get; set; } = "09:00";   // HH:mm
    public string Close { get; set; } = "18:00";  // HH:mm
}

/// <summary>
/// Рабочие часы врача на всю неделю.
/// Хранится в БД как JSONB.
/// </summary>
public class WorkingHours
{
    public DayHours? Mon { get; set; }
    public DayHours? Tue { get; set; }
    public DayHours? Wed { get; set; }
    public DayHours? Thu { get; set; }
    public DayHours? Fri { get; set; }
    public DayHours? Sat { get; set; }
    public DayHours? Sun { get; set; }

    /// <summary>
    /// Стандартные рабочие часы (Пн–Пт 9-18, Сб 9-15, Вс выходной).
    /// </summary>
    public static WorkingHours Default() => new()
    {
        Mon = new DayHours { Open = "09:00", Close = "18:00" },
        Tue = new DayHours { Open = "09:00", Close = "18:00" },
        Wed = new DayHours { Open = "09:00", Close = "18:00" },
        Thu = new DayHours { Open = "09:00", Close = "18:00" },
        Fri = new DayHours { Open = "09:00", Close = "18:00" },
        Sat = new DayHours { Open = "09:00", Close = "15:00" },
        Sun = null
    };

    /// <summary>
    /// Возвращает рабочие часы для конкретного дня недели.
    /// </summary>
    public DayHours? GetForDay(DayOfWeek day) => day switch
    {
        DayOfWeek.Monday => Mon,
        DayOfWeek.Tuesday => Tue,
        DayOfWeek.Wednesday => Wed,
        DayOfWeek.Thursday => Thu,
        DayOfWeek.Friday => Fri,
        DayOfWeek.Saturday => Sat,
        DayOfWeek.Sunday => Sun,
        _ => null
    };
}
