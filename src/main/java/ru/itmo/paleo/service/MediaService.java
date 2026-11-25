package ru.itmo.paleo.service;

import java.util.Arrays;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.request.MediaLinkRequest;
import ru.itmo.paleo.dto.response.AttachmentResponse;
import ru.itmo.paleo.repository.MediaRepository;
import ru.itmo.paleo.repository.RestorationRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.problem;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.number;
import static ru.itmo.paleo.service.InputValidation.required;

@Service
@Transactional
public class MediaService {
    private final ObjectOperationContext context;
    private final MediaRepository repository;
    private final AccessService access;
    private final RestorationRepository restorations;
    private final CollectionQueryService collection;

    public MediaService(ObjectOperationContext context, MediaRepository repository, AccessService access, RestorationRepository restorations, CollectionQueryService collection) {
        this.context = context;
        this.repository = repository;
        this.access = access;
        this.restorations = restorations;
        this.collection = collection;
    }

    private void checkMedia(Actor a,int object,int currentOrg,int restoration) {
        allow(a.admin() || Actor.RESTORER.equals(a.role()) || Actor.MUSEUM.equals(a.role()));
        var record=restoration>0?restorations.lockRestoration(object,restoration):null;
        if (Actor.RESTORER.equals(a.role())) {
            require(restoration>0,"Выберите реставрацию");
            allow(access.owns(a,record.restorerUserOrganizationId()));
        }
        if (Actor.MUSEUM.equals(a.role())) access.member(a,currentOrg);
    }

    public void addLink(Actor a, int object, MediaLinkRequest f) {
        var item = context.lock(a, object);
        int restoration=number(f.restoration());
        checkMedia(a, object, item.currentOrganizationId(), restoration);
        String link=required(f.url(),"url",1000);
        try {
            var uri=java.net.URI.create(link);
            require("https".equals(uri.getScheme()) && uri.getHost()!=null && uri.getUserInfo()==null,"Укажите ссылку HTTPS");
        } catch (IllegalArgumentException e) { throw problem(400,"Некорректная ссылка"); }
        String type=required(f.type(),"type",20);
        require(Set.of("PHOTO","DOCUMENT","OTHER").contains(type),"Выберите тип материала");
        repository.insertLink(object, type, link, restoration>0?restoration:null);
    }

    public void upload(Actor a,int object,int restoration,org.springframework.web.multipart.MultipartFile file) throws java.io.IOException {
        var item = context.lock(a, object);
        checkMedia(a,object,item.currentOrganizationId(),restoration);
        require(file.getSize()>0 && file.getSize()<=5*1024*1024,"Файл должен занимать до 5 МБ");
        byte[] bytes=file.getBytes();
        String mime;
        if (prefix(bytes,new byte[]{(byte)255,(byte)216,(byte)255})) {
            mime="image/jpeg";
        } else if (prefix(bytes,new byte[]{(byte)137,80,78,71,13,10,26,10})) {
            mime="image/png";
        } else if (prefix(bytes,new byte[]{37,80,68,70,45})) {
            mime="application/pdf";
        } else throw problem(400,"Поддерживаются файлы JPEG, PNG и PDF");
        String filename=Objects.toString(file.getOriginalFilename(),"material").replaceAll("[\\p{Cntrl}/\\\\]","_");
        if (filename.length()>200) filename=filename.substring(0,200);
        repository.insertAttachment(object, mime.startsWith("image/")?"PHOTO":"DOCUMENT", restoration>0?restoration:null, filename, mime, bytes);
    }

    private boolean prefix(byte[] data,byte[] signature) {
        return data.length>=signature.length && Arrays.equals(data,0,signature.length,signature,0,signature.length);
    }

    public AttachmentResponse attachment(Actor a,int object,int file) {
        collection.object(a,object);
        return repository.getAttachment(file, object);
    }
}
