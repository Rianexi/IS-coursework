package ru.itmo.paleo.config;

import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import ru.itmo.paleo.entity.Account;

final class AccountPrincipal extends User {
    private final int accountId;
    private final long authVersion;

    AccountPrincipal(Account account) {
        super(account.getId().toString(), account.getPasswordHash(), account.isActive(), true, true, true,
            List.of(new SimpleGrantedAuthority("AUTHENTICATED")));
        accountId = account.getId();
        authVersion = account.getAuthVersion();
    }

    int accountId() { return accountId; }
    long authVersion() { return authVersion; }
}
