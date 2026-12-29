package com.fayas.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import jakarta.validation.constraints.NotBlank;

import com.fayas.backend.dto.request.StudyRequests.PastStudyRequest;
import com.fayas.backend.dto.request.StudyRequests.ProgramChoice;
import com.fayas.backend.validation.BirthDate;
import com.fayas.backend.validation.Rules;

public class UserRequest {

    @Size(max = 100, message = "First name must be at most 100 characters")
    @Pattern(regexp = Rules.PERSON_NAME, message = "First name" + Rules.PERSON_NAME_MESSAGE)
    private String firstName;

    @Size(max = 100, message = "Last name must be at most 100 characters")
    @Pattern(regexp = Rules.PERSON_NAME, message = "Last name" + Rules.PERSON_NAME_MESSAGE)
    private String lastName;

    @NotBlank(message = "Email is required")
    @Pattern(regexp = Rules.EMAIL, message = Rules.EMAIL_MESSAGE)
    @Size(max = 150, message = "Email must be at most 150 characters")
    private String email;

    // BCrypt reads at most 72 bytes. The minimum is checked in UserService,
    // because an empty password on edit means "keep it".
    @Size(max = 72, message = "Password must be at most 72 characters")
    private String password;

    private String role;

    @Size(max = 20, message = "Phone must be at most 20 characters")
    @Pattern(regexp = Rules.PHONE, message = Rules.PHONE_MESSAGE)
    private String phone;

    // Not sent = keep it, sent as null = clear it.
    private Optional<@BirthDate LocalDate> dateOfBirth;

    @Size(max = 1000, message = "Address must be at most 1000 characters")
    private String address;

    // Teacher profile only. Not sent = keep it, sent as null = no department.
    private Optional<Long> departmentId;

    // Teacher profile only. Not sent = keep it, sent empty = clear it.
    @Size(max = 100, message = "Job title must be at most 100 characters")
    private String jobTitle;

    // Student only: the programs that the student follows now. Not sent = keep them.
    @Size(max = 2, message = "A student can follow at most two programs at the same time")
    private List<@NotNull @Valid ProgramChoice> programs;

    // Student only: degrees and diplomas from before. Not sent = keep them.
    @Size(max = 10, message = "Enter at most 10 past studies")
    private List<@NotNull @Valid PastStudyRequest> pastStudies;

    // First Name
    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    // Last Name
    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    // Email
    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    // Password
    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    // Role
    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    // Phone
    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    // Date of Birth
    public Optional<LocalDate> getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(Optional<LocalDate> dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    // Address
    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    // Department (teacher)
    public Optional<Long> getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(Optional<Long> departmentId) {
        this.departmentId = departmentId;
    }

    // Job title (teacher)
    public String getJobTitle() {
        return jobTitle;
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
    }

    // Programs (student)
    public List<ProgramChoice> getPrograms() {
        return programs;
    }

    public void setPrograms(List<ProgramChoice> programs) {
        this.programs = programs;
    }

    // Past studies (student)
    public List<PastStudyRequest> getPastStudies() {
        return pastStudies;
    }

    public void setPastStudies(List<PastStudyRequest> pastStudies) {
        this.pastStudies = pastStudies;
    }
}
