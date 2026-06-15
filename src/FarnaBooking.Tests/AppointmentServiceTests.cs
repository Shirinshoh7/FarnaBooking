using FarnaBooking.Application.Appointments.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using Microsoft.Extensions.Logging.Abstractions;
using MockQueryable.Moq;
using Moq;

namespace FarnaBooking.Tests;

public class AppointmentServiceTests
{
    private readonly Mock<IAppDbContext> _db = new();
    private readonly Mock<ISlotService> _slots = new();
    private readonly Mock<ISmsService> _sms = new();

    private AppointmentService Create() =>
        new(_db.Object, _slots.Object, _sms.Object, NullLogger<AppointmentService>.Instance);

    private void SetupAppointments(params Appointment[] items)
    {
        var mock = items.AsQueryable().BuildMockDbSet();
        _db.Setup(d => d.Appointments).Returns(mock.Object);
    }

    private static Appointment ActiveAppointment(int id = 1) => new()
    {
        Id = id,
        DoctorId = 1,
        Doctor = new Doctor { Id = 1, FullName = "Иванов" },
        ClientName = "Клиент",
        ClientPhone = "+992900000001",
        SlotDate = "2026-07-01",
        SlotTime = "10:00",
        Status = AppointmentStatus.Active
    };

    // ===== CancelAsync =====

    [Fact]
    public async Task CancelAsync_NotFound_ThrowsNotFoundException()
    {
        SetupAppointments(); // пусто

        await Assert.ThrowsAsync<NotFoundException>(() => Create().CancelAsync(999, null));
    }

    [Fact]
    public async Task CancelAsync_AlreadyCancelled_ReturnsWithoutChange()
    {
        var appt = ActiveAppointment();
        appt.Status = AppointmentStatus.Cancelled;
        SetupAppointments(appt);

        var result = await Create().CancelAsync(1, null);

        Assert.Equal(AppointmentStatus.Cancelled, result.Status);
        _db.Verify(d => d.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CancelAsync_ActiveAppointment_SetsCancelledAndSendsSms()
    {
        SetupAppointments(ActiveAppointment());
        _db.Setup(d => d.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);
        _sms.Setup(s => s.SendAsync(It.IsAny<string>(), It.IsAny<string>(),
            It.IsAny<Dictionary<string, string>>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);

        var result = await Create().CancelAsync(1, null);

        Assert.Equal(AppointmentStatus.Cancelled, result.Status);
        _db.Verify(d => d.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        _sms.Verify(s => s.SendAsync("cancelled", "+992900000001",
            It.IsAny<Dictionary<string, string>>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    // ===== CompleteAsync =====

    [Fact]
    public async Task CompleteAsync_NotFound_ThrowsNotFoundException()
    {
        SetupAppointments();

        await Assert.ThrowsAsync<NotFoundException>(() => Create().CompleteAsync(999));
    }

    [Fact]
    public async Task CompleteAsync_CancelledAppointment_ThrowsBadRequest()
    {
        var appt = ActiveAppointment();
        appt.Status = AppointmentStatus.Cancelled;
        SetupAppointments(appt);

        await Assert.ThrowsAsync<BadRequestException>(() => Create().CompleteAsync(1));
    }

    [Fact]
    public async Task CompleteAsync_AlreadyCompleted_ThrowsBadRequest()
    {
        var appt = ActiveAppointment();
        appt.Status = AppointmentStatus.Completed;
        SetupAppointments(appt);

        await Assert.ThrowsAsync<BadRequestException>(() => Create().CompleteAsync(1));
    }

    [Fact]
    public async Task CompleteAsync_ActiveAppointment_SetsCompleted()
    {
        SetupAppointments(ActiveAppointment());
        _db.Setup(d => d.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        var result = await Create().CompleteAsync(1);

        Assert.Equal(AppointmentStatus.Completed, result.Status);
        _db.Verify(d => d.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
