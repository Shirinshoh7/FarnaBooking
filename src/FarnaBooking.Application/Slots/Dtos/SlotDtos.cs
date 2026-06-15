using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Slots.Dtos;

public record SlotDto(string Time, SlotStatus Status, int? BlockedId);

public record FreeSlotsResponse(string Date, List<string> Slots);
