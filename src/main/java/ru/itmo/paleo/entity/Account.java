package ru.itmo.paleo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "\"User\"")
public class Account {
    @Id private Integer id;
    private String login;
    @Column(name = "password_hash") private String passwordHash;
    @Column(name = "full_name") private String fullName;
    private boolean active;
    @Column(name = "auth_version") private long authVersion;

    protected Account() {}

    public Integer getId() { return id; }
    public String getPasswordHash() { return passwordHash; }
    public boolean isActive() { return active; }
    public long getAuthVersion() { return authVersion; }
}
