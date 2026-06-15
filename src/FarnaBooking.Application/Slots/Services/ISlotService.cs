using FarnaBooking.Application.Slots.Dtos;

namespace FarnaBooking.Application.Slots.Services;

public interface ISlotService
{
    /// <summary>Все слоты дня с тегами FREE / BOOKED / BLOCKED. Для админов и врачей.</summary>
    Task<List<SlotDto>> GetSlotsAsync(int doctorId, string date, CancellationToken ct = default);

    /// <summary>Только свободные слоты, с фильтрацией прошедших по времени Душанбе. Для публичного виджета.</summary>
    Task<List<string>> GetFreeSlotsAsync(int doctorId, string date, CancellationToken ct = default);

    /// <summary>Проверка, можно ли выбрать дату (не в прошлом, не воскресенье).</summary>
    bool IsDateSelectable(string date);

    /// <summary>Сгенерировать сетку слотов из рабочих часов и длительности.</summary>
    List<string> GenerateDaySlots(string? open, string? close, int durationMinutes);
}
