package ru.itmo.paleo.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.repository.AuditContext;
import ru.itmo.paleo.repository.DemoDataRepository;
import ru.itmo.paleo.repository.DiscoveryRepository;

@Component
@org.springframework.core.annotation.Order(100)
class InitialData implements ApplicationRunner {
    private final DemoDataRepository repository;
    private final DiscoveryRepository discoveries;
    private final AuditContext audit;
    private final PasswordEncoder passwords;
    private final boolean demo;
    private final String initialPassword;

    InitialData(DemoDataRepository repository, DiscoveryRepository discoveries, AuditContext audit, PasswordEncoder passwords,@Value("${app.demo}") boolean demo,
        @Value("${INITIAL_ADMIN_PASSWORD:}") String initialPassword) {
        this.repository=repository;
        this.discoveries=discoveries;
        this.audit=audit;
        this.passwords=passwords;
        this.demo=demo;
        this.initialPassword=initialPassword;
    }
    @Override @Transactional
    public void run(ApplicationArguments arguments) {
        repository.lockInitialization();
        if (repository.accountCount()!=0) return;
        if (!demo && initialPassword.isBlank()) return;
        if (!demo && "PaleoDemo2026".equals(initialPassword)) {
            throw new IllegalArgumentException("Choose a non-demonstration INITIAL_ADMIN_PASSWORD");
        }
        String password=demo?"PaleoDemo2026":initialPassword;
        if (password.length()<12 || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72) {
            throw new IllegalArgumentException("INITIAL_ADMIN_PASSWORD must be at least 12 characters and at most 72 UTF-8 bytes");
        }
        add("admin","Алексей Смирнов","ADMIN","Центр учёта коллекций","CENTRAL_ORGANIZATION","Администратор",password);
        if (!demo) return;
        int author=add("paleontologist","Иван Петров","PALEONTOLOGIST","Институт палеонтологии","RESEARCH_INSTITUTE","Палеонтолог",password);
        int museum=add("museum_employee","Мария Иванова","MUSEUM_EMPLOYEE","Палеонтологический музей","MUSEUM","Хранитель",password);
        add("restorer","Пётр Соколов","RESTORER","Лаборатория консервации","RESTORATION_LAB","Реставратор",password);
        int admin=repository.adminId();
        int user=repository.userId(author);
        int organization=repository.organizationId(author);
        audit.setActor(admin);
        specimen(admin,user,organization,museum,"PAL-001","Аммонит из известняка","Ammonoidea","Ульяновская область",54.31,48.40,"Спиральная раковина сохранилась в известняковой матрице.");
        specimen(admin,user,organization,museum,"PAL-002","Зуб шерстистого мамонта","Mammuthus primigenius","Республика Саха",62.03,129.73,"Фрагмент коренного зуба с хорошо различимыми пластинами.");
        specimen(admin,user,organization,museum,"PAL-003","Отпечаток трилобита","Trilobita","Ленинградская область",59.90,32.31,"Отпечаток панциря на поверхности осадочной породы.");
    }
    private int add(String login,String name,String role,String org,String type,String position,String password) {
        int g=repository.insertOrganization(org, type);
        int u=repository.insertUser(login, name, role, passwords.encode(password));
        return repository.insertMembership(u, g, position);
    }
    private void specimen(int admin,int author,int org,int keeper,String inventory,String name,String taxon,
        String location,double lat,double lon,String description) {
        int object=discoveries.registerObject(admin,name,inventory,author,org);
        repository.initializeObject(description, taxon, keeper, keeper, object);
        repository.initializeDiscovery(location, lat, lon, object);
    }
}
