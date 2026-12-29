package com.fayas.backend.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import com.fayas.backend.dto.response.StudyResponses.PastStudyResponse;
import com.fayas.backend.dto.response.StudyResponses.StudentProgramResponse;

public class StudentResponse {

    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private LocalDate dateOfBirth;
    private String address;
    private OffsetDateTime createdAt;
    private Long batchId;
    private String batchName;

    // What the student studies: the first program comes first.
    private List<StudentProgramResponse> programs;
    // Only with one student, not in lists.
    private List<PastStudyResponse> pastStudies;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Long getBatchId() {
        return batchId;
    }

    public void setBatchId(Long batchId) {
        this.batchId = batchId;
    }

    public String getBatchName() {
        return batchName;
    }

    public void setBatchName(String batchName) {
        this.batchName = batchName;
    }

    public List<StudentProgramResponse> getPrograms() {
        return programs;
    }

    public void setPrograms(List<StudentProgramResponse> programs) {
        this.programs = programs;
    }

    public List<PastStudyResponse> getPastStudies() {
        return pastStudies;
    }

    public void setPastStudies(List<PastStudyResponse> pastStudies) {
        this.pastStudies = pastStudies;
    }

}