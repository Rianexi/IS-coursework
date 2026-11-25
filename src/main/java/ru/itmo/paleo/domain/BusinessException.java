package ru.itmo.paleo.domain;

public final class BusinessException extends RuntimeException {
    private final int status;

    private BusinessException(int status, String message) {
        super(message);
        this.status = status;
    }

    public int status() { return status; }

    public static BusinessException problem(int status, String message) {
        return new BusinessException(status, message);
    }

    public static void require(boolean valid, String message) {
        if (!valid) throw problem(400, message);
    }

    public static void allow(boolean valid) {
        if (!valid) throw problem(403, "Недостаточно прав для операции");
    }
}
