using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Application.Auth.Dtos;
using FarnaBooking.Application.Catalog.Dtos;
using FarnaBooking.Application.Doctors.Dtos;
using FarnaBooking.Application.Problems.Dtos;
using FarnaBooking.Application.Users.Dtos;
using FluentValidation;

namespace FarnaBooking.Application.Common.Validators;

public class CreateAppointmentValidator : AbstractValidator<CreateAppointmentRequest>
{
    public CreateAppointmentValidator()
    {
        RuleFor(x => x.DoctorId).GreaterThan(0);
        RuleFor(x => x.ClientName).NotEmpty().MinimumLength(2).MaximumLength(120);
        RuleFor(x => x.ClientPhone)
            .NotEmpty()
            .Matches(@"^\+992\d{9}$")
            .WithMessage("Phone must be in +992XXXXXXXXX format");
        RuleFor(x => x.SlotDate).Matches(@"^\d{4}-\d{2}-\d{2}$");
        RuleFor(x => x.SlotTime).Matches(@"^\d{2}:\d{2}$");
    }
}

public class LoginValidator : AbstractValidator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(x => x.Login).NotEmpty();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public class CreateDoctorValidator : AbstractValidator<CreateDoctorRequest>
{
    public CreateDoctorValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MinimumLength(2);
        RuleFor(x => x.Specialty).NotEmpty();
    }
}

public class CreateServiceValidator : AbstractValidator<CreateServiceRequest>
{
    public CreateServiceValidator()
    {
        RuleFor(x => x.NameRu).NotEmpty();
        RuleFor(x => x.NameTj).NotEmpty();
        RuleFor(x => x.NameEn).NotEmpty();
        RuleFor(x => x.DurationMinutes).GreaterThan(0).When(x => x.DurationMinutes.HasValue);
    }
}

public class CreateCategoryValidator : AbstractValidator<CreateCategoryRequest>
{
    public CreateCategoryValidator()
    {
        RuleFor(x => x.NameRu).NotEmpty();
        RuleFor(x => x.NameTj).NotEmpty();
        RuleFor(x => x.NameEn).NotEmpty();
        RuleFor(x => x.Type)
            .Must(t => t == null || t == "problem" || t == "service")
            .WithMessage("Type must be 'problem' or 'service'");
    }
}

public class CreateProblemValidator : AbstractValidator<CreateProblemRequest>
{
    public CreateProblemValidator()
    {
        RuleFor(x => x.LabelRu).NotEmpty().MinimumLength(2);
        RuleFor(x => x.LabelTj).NotEmpty().MinimumLength(2);
        RuleFor(x => x.LabelEn).NotEmpty().MinimumLength(2);
    }
}

public class CreateStaffValidator : AbstractValidator<CreateStaffRequest>
{
    public CreateStaffValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MinimumLength(2);
        RuleFor(x => x.Phone)
            .Matches(@"^\+992\d{9}$").When(x => !string.IsNullOrEmpty(x.Phone))
            .WithMessage("Phone must be in +992XXXXXXXXX format");
    }
}
