using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Common.Services;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using FarnaBooking.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;

namespace FarnaBooking.Tests.Slots;

public class SlotServiceTests
{
    private readonly Mock<IDateTimeProvider> _clockMock = new();
    private readonly Mock<IConfigService> _configMock = new();

    private AppDbContext CreateDb(string name)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(name)
            .Options;
        return new AppDbContext(options);
    }

    private SlotService CreateService(AppDbContext db)
    {
        _configMock.Setup(c => c.GetSlotDurationAsync(default)).ReturnsAsync(30);
        // По умолчанию: сегодня 2026-06-15 (понедельник), сейчас 10:00
        _clockMock.Setup(c => c.DushanbeToday()).Returns("2026-06-15");
        _clockMock.Setup(c => c.DushanbeMinutesOfDay()).Returns(10 * 60);
        return new SlotService(db, _configMock.Object, _clockMock.Object);
    }

    // ===== GenerateDaySlots =====

    [Fact]
    public void GenerateDaySlots_StandardDay_Returns18Slots()
    {
        var service = CreateService(CreateDb(nameof(GenerateDaySlots_StandardDay_Returns18Slots)));
        var slots = service.GenerateDaySlots("09:00", "18:00", 30);

        slots.Should().HaveCount(18);
        slots.First().Should().Be("09:00");
        slots.Last().Should().Be("17:30");
    }

    [Fact]
    public void GenerateDaySlots_HourDuration_Returns9Slots()
    {
        var service = CreateService(CreateDb(nameof(GenerateDaySlots_HourDuration_Returns9Slots)));
        var slots = service.GenerateDaySlots("09:00", "18:00", 60);

        slots.Should().HaveCount(9);
        slots.Should().Contain("09:00").And.Contain("17:00");
    }

    [Fact]
    public void GenerateDaySlots_NullHours_ReturnsEmpty()
    {
        var service = CreateService(CreateDb(nameof(GenerateDaySlots_NullHours_ReturnsEmpty)));
        var slots = service.GenerateDaySlots(null, null, 30);
        slots.Should().BeEmpty();
    }

    // ===== IsDateSelectable =====

    [Fact]
    public void IsDateSelectable_Today_True()
    {
        var service = CreateService(CreateDb(nameof(IsDateSelectable_Today_True)));
        service.IsDateSelectable("2026-06-15").Should().BeTrue();
    }

    [Fact]
    public void IsDateSelectable_Past_False()
    {
        var service = CreateService(CreateDb(nameof(IsDateSelectable_Past_False)));
        service.IsDateSelectable("2026-06-14").Should().BeFalse();
    }

    [Fact]
    public void IsDateSelectable_Sunday_False()
    {
        // 2026-06-21 = воскресенье
        var service = CreateService(CreateDb(nameof(IsDateSelectable_Sunday_False)));
        service.IsDateSelectable("2026-06-21").Should().BeFalse();
    }

    [Fact]
    public void IsDateSelectable_InvalidFormat_False()
    {
        var service = CreateService(CreateDb(nameof(IsDateSelectable_InvalidFormat_False)));
        service.IsDateSelectable("15.06.2026").Should().BeFalse();
        service.IsDateSelectable("not-a-date").Should().BeFalse();
    }

    // ===== GetSlotsAsync =====

    [Fact]
    public async Task GetSlotsAsync_NoAppointments_AllFree()
    {
        var db = CreateDb(nameof(GetSlotsAsync_NoAppointments_AllFree));
        db.Doctors.Add(new Doctor
        {
            Id = 1,
            FullName = "Test",
            Specialty = "Терапевт",
            WorkingHours = WorkingHours.Default()
        });
        await db.SaveChangesAsync();

        var service = CreateService(db);
        var slots = await service.GetSlotsAsync(1, "2026-06-15");  // Понедельник

        slots.Should().NotBeEmpty();
        slots.Should().AllSatisfy(s => s.Status.Should().Be(SlotStatus.Free));
    }

    [Fact]
    public async Task GetSlotsAsync_WithAppointment_OneBooked()
    {
        var db = CreateDb(nameof(GetSlotsAsync_WithAppointment_OneBooked));
        db.Doctors.Add(new Doctor
        {
            Id = 1,
            FullName = "Test",
            Specialty = "Терапевт",
            WorkingHours = WorkingHours.Default()
        });
        db.Appointments.Add(new Appointment
        {
            DoctorId = 1,
            SlotDate = "2026-06-15",
            SlotTime = "10:00",
            ClientName = "John",
            ClientPhone = "+992900000001",
            Status = AppointmentStatus.Active
        });
        await db.SaveChangesAsync();

        var service = CreateService(db);
        var slots = await service.GetSlotsAsync(1, "2026-06-15");

        slots.First(s => s.Time == "10:00").Status.Should().Be(SlotStatus.Booked);
        slots.Count(s => s.Status == SlotStatus.Booked).Should().Be(1);
    }

    [Fact]
    public async Task GetSlotsAsync_Sunday_ReturnsEmpty()
    {
        var db = CreateDb(nameof(GetSlotsAsync_Sunday_ReturnsEmpty));
        db.Doctors.Add(new Doctor
        {
            Id = 1,
            FullName = "Test",
            Specialty = "Терапевт",
            WorkingHours = WorkingHours.Default()  // Sun = null
        });
        await db.SaveChangesAsync();

        var service = CreateService(db);
        var slots = await service.GetSlotsAsync(1, "2026-06-21");  // Воскресенье

        slots.Should().BeEmpty();
    }

    // ===== GetFreeSlotsAsync =====

    [Fact]
    public async Task GetFreeSlotsAsync_Today_FiltersPastTimes()
    {
        var db = CreateDb(nameof(GetFreeSlotsAsync_Today_FiltersPastTimes));
        db.Doctors.Add(new Doctor
        {
            Id = 1,
            FullName = "Test",
            Specialty = "Терапевт",
            WorkingHours = WorkingHours.Default()
        });
        await db.SaveChangesAsync();

        // Текущее время в Душанбе: 10:00. Слоты до 10:00 должны быть отфильтрованы.
        var service = CreateService(db);
        var slots = await service.GetFreeSlotsAsync(1, "2026-06-15");

        slots.Should().NotContain("09:00");
        slots.Should().NotContain("09:30");
        slots.Should().NotContain("10:00");  // 10*60 не больше 10*60
        slots.Should().Contain("10:30");
    }
}
