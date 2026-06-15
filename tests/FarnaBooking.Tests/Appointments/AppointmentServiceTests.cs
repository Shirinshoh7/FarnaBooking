using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Application.Appointments.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Slots.Dtos;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using FarnaBooking.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace FarnaBooking.Tests.Appointments;

public class AppointmentServiceTests
{
    private readonly Mock<ISlotService> _slotsMock = new();
    private readonly Mock<ISmsService> _smsMock = new();

    private AppDbContext CreateDb(string name)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(name)
            .Options;
        return new AppDbContext(options);
    }

    private AppointmentService CreateService(AppDbContext db)
    {
        _smsMock.Setup(s => s.SendAsync(It.IsAny<string>(), It.IsAny<string>(),
            It.IsAny<Dictionary<string, string>>(), default)).ReturnsAsync(true);
        return new AppointmentService(db, _slotsMock.Object, _smsMock.Object,
            NullLogger<AppointmentService>.Instance);
    }

    private void SetupFreeSlot(string time)
    {
        _slotsMock.Setup(s => s.IsDateSelectable(It.IsAny<string>())).Returns(true);
        _slotsMock.Setup(s => s.GetSlotsAsync(It.IsAny<int>(), It.IsAny<string>(), default))
            .ReturnsAsync(new List<SlotDto> { new(time, SlotStatus.Free, null) });
    }

    private void SetupBookedSlot(string time)
    {
        _slotsMock.Setup(s => s.IsDateSelectable(It.IsAny<string>())).Returns(true);
        _slotsMock.Setup(s => s.GetSlotsAsync(It.IsAny<int>(), It.IsAny<string>(), default))
            .ReturnsAsync(new List<SlotDto> { new(time, SlotStatus.Booked, null) });
    }

    [Fact]
    public async Task CreateAsync_ValidRequest_CreatesAppointment()
    {
        var db = CreateDb(nameof(CreateAsync_ValidRequest_CreatesAppointment));
        db.Doctors.Add(new Doctor { Id = 1, FullName = "Dr. House", Specialty = "Терапевт", IsActive = true });
        await db.SaveChangesAsync();

        SetupFreeSlot("10:00");
        var service = CreateService(db);

        var request = new CreateAppointmentRequest(
            DoctorId: 1, ServiceId: null,
            ClientName: "Иван Иванов",
            ClientPhone: "+992900123456",
            ClientGender: Gender.Male,
            SlotDate: "2026-06-15",
            SlotTime: "10:00"
        );

        var result = await service.CreateAsync(request, CreatedBy.Client);

        result.ClientName.Should().Be("Иван Иванов");
        result.Status.Should().Be(AppointmentStatus.Active);
        (await db.Appointments.CountAsync()).Should().Be(1);
    }

    [Fact]
    public async Task CreateAsync_PastDate_ThrowsBadRequest()
    {
        var db = CreateDb(nameof(CreateAsync_PastDate_ThrowsBadRequest));
        _slotsMock.Setup(s => s.IsDateSelectable(It.IsAny<string>())).Returns(false);
        var service = CreateService(db);

        var request = new CreateAppointmentRequest(
            1, null, "John", "+992900000000", null, "2020-01-01", "10:00");

        await service.Invoking(s => s.CreateAsync(request, CreatedBy.Client))
            .Should().ThrowAsync<BadRequestException>();
    }

    [Fact]
    public async Task CreateAsync_DoctorNotFound_ThrowsNotFound()
    {
        var db = CreateDb(nameof(CreateAsync_DoctorNotFound_ThrowsNotFound));
        _slotsMock.Setup(s => s.IsDateSelectable(It.IsAny<string>())).Returns(true);
        var service = CreateService(db);

        var request = new CreateAppointmentRequest(
            999, null, "John", "+992900000000", null, "2026-06-15", "10:00");

        await service.Invoking(s => s.CreateAsync(request, CreatedBy.Client))
            .Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task CreateAsync_BookedSlot_ThrowsConflict()
    {
        var db = CreateDb(nameof(CreateAsync_BookedSlot_ThrowsConflict));
        db.Doctors.Add(new Doctor { Id = 1, FullName = "Dr", Specialty = "T", IsActive = true });
        await db.SaveChangesAsync();

        SetupBookedSlot("10:00");
        var service = CreateService(db);

        var request = new CreateAppointmentRequest(
            1, null, "John", "+992900000000", null, "2026-06-15", "10:00");

        await service.Invoking(s => s.CreateAsync(request, CreatedBy.Client))
            .Should().ThrowAsync<ConflictException>();
    }

    [Fact]
    public async Task CancelAsync_ActiveAppointment_BecomesCancelled()
    {
        var db = CreateDb(nameof(CancelAsync_ActiveAppointment_BecomesCancelled));
        db.Doctors.Add(new Doctor { Id = 1, FullName = "Dr", Specialty = "T" });
        db.Appointments.Add(new Appointment
        {
            Id = 1, DoctorId = 1, SlotDate = "2026-06-15", SlotTime = "10:00",
            ClientName = "John", ClientPhone = "+992900000000",
            Status = AppointmentStatus.Active
        });
        await db.SaveChangesAsync();

        var service = CreateService(db);
        var result = await service.CancelAsync(1, "Не явится");

        result.Status.Should().Be(AppointmentStatus.Cancelled);
    }

    [Fact]
    public async Task CompleteAsync_ActiveAppointment_BecomesCompleted()
    {
        var db = CreateDb(nameof(CompleteAsync_ActiveAppointment_BecomesCompleted));
        db.Doctors.Add(new Doctor { Id = 1, FullName = "Dr", Specialty = "T" });
        db.Appointments.Add(new Appointment
        {
            Id = 1, DoctorId = 1, SlotDate = "2026-06-15", SlotTime = "10:00",
            ClientName = "John", ClientPhone = "+992900000000",
            Status = AppointmentStatus.Active
        });
        await db.SaveChangesAsync();

        var service = CreateService(db);
        var result = await service.CompleteAsync(1);

        result.Status.Should().Be(AppointmentStatus.Completed);
    }

    [Fact]
    public async Task CompleteAsync_AlreadyCancelled_ThrowsBadRequest()
    {
        var db = CreateDb(nameof(CompleteAsync_AlreadyCancelled_ThrowsBadRequest));
        db.Doctors.Add(new Doctor { Id = 1, FullName = "Dr", Specialty = "T" });
        db.Appointments.Add(new Appointment
        {
            Id = 1, DoctorId = 1, SlotDate = "2026-06-15", SlotTime = "10:00",
            ClientName = "John", ClientPhone = "+992900000000",
            Status = AppointmentStatus.Cancelled
        });
        await db.SaveChangesAsync();

        var service = CreateService(db);
        await service.Invoking(s => s.CompleteAsync(1))
            .Should().ThrowAsync<BadRequestException>();
    }
}
