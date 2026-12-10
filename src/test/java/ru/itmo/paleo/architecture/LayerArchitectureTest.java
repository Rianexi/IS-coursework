package ru.itmo.paleo.architecture;

import static org.junit.jupiter.api.Assertions.*;
import java.lang.reflect.Modifier;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.stereotype.Service;

class LayerArchitectureTest {
    private List<Class<?>> classes(String layer) throws Exception {
        var result = new ArrayList<Class<?>>();
        var root = Path.of("build/classes/java/main/ru/itmo/paleo", layer);
        try (var files = Files.walk(root)) {
            for (var file : files.filter(p -> p.toString().endsWith(".class") && !p.getFileName().toString().contains("$")).toList()) {
                String name = "ru.itmo.paleo." + layer + "." + root.relativize(file).toString()
                    .replace('\\', '.').replace('/', '.').replaceAll("\\.class$", "");
                result.add(Class.forName(name, false, getClass().getClassLoader()));
            }
        }
        assertFalse(result.isEmpty(), "No compiled classes found for layer: " + layer);
        return result;
    }

    private void forbidDependencies(String layer, String... forbidden) throws Exception {
        for (var type : classes(layer)) {
            for (var field : type.getDeclaredFields()) {
                for (String prefix : forbidden) assertFalse(field.getType().getName().startsWith(prefix), type + " depends on " + field.getType());
            }
            for (var constructor : type.getDeclaredConstructors()) {
                for (var parameter : constructor.getParameterTypes()) {
                    for (String prefix : forbidden) assertFalse(parameter.getName().startsWith(prefix), type + " depends on " + parameter);
                }
            }
        }
    }

    @Test void controllersDelegatePersistenceToServices() throws Exception {
        forbidDependencies("controller", "ru.itmo.paleo.repository", "org.springframework.jdbc", "jakarta.persistence");
    }
    @Test void persistenceDoesNotDependOnWebOrServiceLayers() throws Exception {
        forbidDependencies("repository", "ru.itmo.paleo.controller", "ru.itmo.paleo.service", "jakarta.servlet");
        forbidDependencies("service", "ru.itmo.paleo.controller", "jakarta.servlet");
    }
    @Test void servicesUseEncapsulatedImmutableDependencies() throws Exception {
        for (var type : classes("service")) if (type.isAnnotationPresent(Service.class)) {
            for (var field : type.getDeclaredFields()) if (!Modifier.isStatic(field.getModifiers())) {
                assertTrue(Modifier.isPrivate(field.getModifiers()) && Modifier.isFinal(field.getModifiers()), type + ": " + field.getName());
            }
        }
    }
    @Test void requestAndResponseModelsAreImmutableRecords() throws Exception {
        for (var type : classes("dto")) assertTrue(type.isRecord(), type + " should be an immutable record");
    }
}
