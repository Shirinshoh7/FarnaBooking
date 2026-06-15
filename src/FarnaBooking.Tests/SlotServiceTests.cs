using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Common.Services;
using FarnaBooking.Application.Slots.Services;
using Moq;

namespace FarnaBooking.Tests;

public class SlotServiceTests
{
    private readonly Mock<IAppDbContext> _db = new();
    private readonly Mock<IConfigService> _config = new();
    private readonly Mock<IDateTimeProvider> _clock = new();

    private SlotService Create() => new(_db.Object, _config.Object, _clock.Object);

    // ===== GenerateDaySlots =====

    [Fact]
    public void GenerateDaySlots_StandardDay_Returns18Slots()
    {
        var service = Create();
        var slots = service.GenerateDaySlots("09:00", "18:00", 30);

        Assert.Equal(18, slots.Count);
        Assert.Equal("09:00", slots[0]);
        Assert.Equal("17:30", slots[^1]);
    }

    [Fact]
    public void GenerateDaySlots_Saturday_Returns12Slots()
    {
        var service = Create();
        var slots = service.GenerateDaySlots("09:00", "15:00", 30);

        Assert.Equal(12, slots.Count);
        Assert.Equal("14:30", slots[^1]);
    }

    [Fact]
    public void GenerateDaySlots_60MinDuration_Returns9Slots()
    {
        var service = Create();
        var slots = service.GenerateDaySlots("09:00", "18:00", 60);

        Assert.Equal(9, slots.Count);
        Assert.Equal("09:00", slots[0]);
        Assert.Equal("17:00", slots[^1]);
    }

    [Fact]
    public void GenerateDaySlots_NullOpen_ReturnsEmpty()
    {
        var service = Create();
        Assert.Empty(service.GenerateDaySlots(null, "18:00", 30));
    }

    [Fact]
    public void GenerateDaySlots_NullClose_ReturnsEmpty()
    {
        var service = Create();
        Assert.Empty(service.GenerateDaySlots("09:00", null, 30));
    }

    [Fact]
    public void GenerateDaySlots_SameOpenClose_ReturnsEmpty()
    {
        var service = Create();
        Assert.Empty(service.GenerateDaySlots("09:00", "09:00", 30));
    }

    [Fact]
    public void GenerateDaySlots_DurationLargerThanWindow_ReturnsEmpty()
    {
        var service = Create();
        Assert.Empty(service.GenerateDaySlots("09:00", "09:20", 30));
    }

    // ===== IsDateSelectable =====

    [Theory]
    [InlineData("2026-06-14")]  // вчера
    [InlineData("2020-01-01")]  // далёкое прошлое
    public void IsDateSelectable_PastDate_ReturnsFalse(string date)
    {
        _clock.Setup(c => c.DushanbeToday()).Returns("2026-06-15");
        Assert.False(Create().IsDateSelectable(date));
    }

    [Fact]
    public void IsDateSelectable_TodayDate_ReturnsTrue()
    {
        _clock.Setup(c => c.DushanbeToday()).Returns("2026-06-15");
        Assert.True(Create().IsDateSelectable("2026-06-15"));
    }

    [Fact]
    public void IsDateSelectable_FutureWeekday_ReturnsTrue()
    {
        _clock.Setup(c => c.DushanbeToday()).Returns("2026-06-15");
        Assert.True(Create().IsDateSelectable("2026-06-22")); // понедельник
    }

    [Fact]
    public void IsDateSelectable_Sunday_ReturnsFalse()
    {
        _clock.Setup(c => c.DushanbeToday()).Returns("2026-06-15");
        Assert.False(Create().IsDateSelectable("2026-06-21")); // воскресенье
    }

    [Theory]
    [InlineData("")]
    [InlineData("15-06-2026")]
    [InlineData("2026/06/15")]
    [InlineData("not-a-date")]
    public void IsDateSelectable_InvalidFormat_ReturnsFalse(string date)
    {
        _clock.Setup(c => c.DushanbeToday()).Returns("2026-06-15");
        Assert.False(Create().IsDateSelectable(date));
    }
}
