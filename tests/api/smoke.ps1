# Creates fixtures: use an isolated demo database, as described in tests/README.md.
param([string]$Base = 'http://127.0.0.1:58081')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
function Login([string]$Login) {
    $state = [Microsoft.PowerShell.Commands.WebRequestSession]::new()
    $csrf = Invoke-RestMethod "$Base/api/csrf" -WebSession $state
    $headers = @{}
    $headers[$csrf.header] = $csrf.token
    Invoke-RestMethod "$Base/api/login" -Method Post -WebSession $state -Headers $headers -Body @{
        username=$Login;password='PaleoDemo2026'
    } | Out-Null
    return $state
}
function Get-Api($state,[string]$Path) {
    Invoke-RestMethod "$Base/api$Path" -WebSession $state
}
function Post-Api($state,[string]$Path,$Form) {
    $csrf = Get-Api $state '/csrf'
    $headers = @{}
    $headers[$csrf.header] = $csrf.token
    Invoke-RestMethod "$Base/api$Path" -WebSession $state -Headers $headers -Method Post `
        -ContentType 'application/json; charset=utf-8' -Body (ConvertTo-Json -InputObject $Form -Depth 8 -Compress)
}
function Assert($Condition,[string]$Message) {
    if (!$Condition) { throw $Message }
}
function Expect-Http([int]$Status,[scriptblock]$Operation) {
    try { & $Operation | Out-Null }
    catch {
        if ([int]$_.Exception.Response.StatusCode -eq $Status) { return }
        throw
    }
    throw "Expected HTTP $Status"
}
Expect-Http 401 { Invoke-RestMethod "$Base/api/objects" }
$admin = Login 'admin'
$finder = Login 'paleontologist'
$museum = Login 'museum_employee'
$lab = Login 'restorer'
$directory = Get-Api $admin '/directory'
$finderId = ($directory.accounts | Where-Object login -eq 'paleontologist').id
$museumId = ($directory.accounts | Where-Object login -eq 'museum_employee').id
$restorerId = ($directory.accounts | Where-Object login -eq 'restorer').id
$author = $directory.memberships | Where-Object user_id -eq $finderId | Select-Object -First 1
$keeper = $directory.memberships | Where-Object user_id -eq $museumId | Select-Object -First 1
$restorer = $directory.memberships | Where-Object user_id -eq $restorerId | Select-Object -First 1
$suffix = [guid]::NewGuid().ToString('N').Substring(0,8)
$extraOrg = Post-Api $admin '/directory/organization' @{name="Учебный музей $suffix";type='MUSEUM'}
$extraAccount = Post-Api $admin '/directory/account' @{
    login="tester-$suffix";name='Учебный сотрудник';role='MUSEUM_EMPLOYEE';password='PaleoDemo2026'
    organization=$extraOrg.id;position='Хранитель'
}
Post-Api $admin '/directory/membership' @{
    user=$extraAccount.id;organization=$extraOrg.id;position='Старший хранитель'
} | Out-Null
$temporaryAccount = Login "tester-$suffix"
$member = (Get-Api $temporaryAccount '/me').account.memberships[0]
Assert ($member.organization_id -eq $extraOrg.id -and $member.position -eq 'Старший хранитель') 'Directory update failed'
Post-Api $admin '/directory/account' @{
    id=$extraAccount.id;login="tester-$suffix";name='Учебный сотрудник';role='MUSEUM_EMPLOYEE';active=$false
} | Out-Null
Expect-Http 401 { Get-Api $temporaryAccount '/me' }
$name = "Проверка аммонита $([guid]::NewGuid().ToString('N').Substring(0,8))"
$form = @{name=$name;taxon='Ammonoidea';description='Описание';condition='Скол';discoverer=$author.id;
    date='2026-01-11';latitude='55.75';longitude='37.62';location='Москва';holder=$keeper.id}
$submission = Post-Api $finder '/submissions' $form
Expect-Http 403 { Post-Api $finder '/objects' $form }
$form.submission=$submission.id
$registered = Post-Api $admin '/objects' $form
$id = $registered.id
$path = "/objects/$id"
Expect-Http 400 { Post-Api $admin '/objects' $form }
Assert ((Get-Api $finder "$path").object.discoverer_id -eq $author.user_id) 'Discoverer missing'
Expect-Http 404 { Get-Api $lab "$path" }
$found = Get-Api $admin ('/objects?q='+[uri]::EscapeDataString($name)+'&org='+$keeper.organization_id+'&finder='+$author.user_id)
Assert ($found.Count -eq 1) 'Filtered collection mismatch'
Expect-Http 403 { Post-Api $museum "$path/edit" @{field='description';value='Запрещено'} }
Post-Api $museum "$path/change" @{field='description';value='Новое описание';reason='Уточнение'} | Out-Null
$change=(Get-Api $admin $path).changes[0].id
Post-Api $admin "$path/approve-change" @{id=$change} | Out-Null
$data=Get-Api $museum $path
Assert ($data.object.description -eq 'Новое описание' -and $data.changes[0].old_value -eq 'Описание') 'Change not applied'
Post-Api $museum "$path/change" @{field='taxon';value='Trilobita';reason='Уточнение'} | Out-Null
$rejected=(Get-Api $admin $path).changes[0].id
Post-Api $admin "$path/reject-change" @{id=$rejected;comment='Исследование не подтвердило новый таксон'} | Out-Null
Assert ((Get-Api $museum $path).object.taxon -eq 'Ammonoidea') 'Rejected change was applied'
Post-Api $museum "$path/request-restoration" @{reason='Консервация'} | Out-Null
$request=(Get-Api $admin $path).restorationRequests[0].id
Post-Api $admin "$path/approve-restoration" @{id=$request;restorer=$restorer.id} | Out-Null
$detail=Get-Api $lab $path
$work=$detail.restorations[0].id
$outgoing=$detail.movements[0].id
Expect-Http 400 { Post-Api $lab "$path/start-restoration" @{id=$work;verified=$true;condition='Скол'} }
Post-Api $museum "$path/send" @{id=$outgoing} | Out-Null
Assert ((Get-Api $admin $path).object.status -eq 'IN_TRANSFER') 'Send trigger failed'
Post-Api $lab "$path/receive" @{id=$outgoing} | Out-Null
Post-Api $lab "$path/start-restoration" @{id=$work;verified=$true;condition='Скол'} | Out-Null
Assert ((Get-Api $lab $path).object.status -eq 'ON_RESTORATION') 'Start trigger failed'
Post-Api $lab "$path/progress-restoration" @{id=$work;work='Очистка'} | Out-Null
Post-Api $lab "$path/media" @{restoration=$work;type='PHOTO';url='https://example.org/condition.png'} | Out-Null
$file = [IO.Path]::GetTempFileName()
try {
    $png = [Convert]::FromBase64String('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jLdoAAAAASUVORK5CYII=')
    [IO.File]::WriteAllBytes($file,$png)
    $csrf = Get-Api $lab '/csrf'
    $headers = @{}
    $headers[$csrf.header] = $csrf.token
    Invoke-RestMethod "$Base/api$path/attachments" -WebSession $lab -Headers $headers -Method Post -Form @{
        file=Get-Item -LiteralPath $file;restoration=$work
    } | Out-Null
    $mediaId=(Get-Api $lab $path).media[0].id
    $download=Invoke-WebRequest "$Base/api$path/attachments/$mediaId" -WebSession $lab
    Assert ([Convert]::ToBase64String($download.Content) -eq [Convert]::ToBase64String($png)) 'File changed during upload or download'
} finally { Remove-Item -LiteralPath $file }
Post-Api $lab "$path/finish-restoration" @{id=$work;work='Очистка и укрепление';result='Стабилизирован'} | Out-Null
Assert ((Get-Api $lab $path).object.status -eq 'RETURNING') 'Completion trigger failed'
Post-Api $lab "$path/return-restoration" @{id=$work} | Out-Null
$return=(Get-Api $lab $path).movements[0].id
Post-Api $lab "$path/send" @{id=$return} | Out-Null
Post-Api $museum "$path/receive" @{id=$return} | Out-Null
$data=Get-Api $admin $path
Assert ($data.object.status -eq 'IN_STORAGE' -and $data.object.current_organization_id -eq $keeper.organization_id) 'Return trigger failed'
Assert ($data.audit.Count -gt 10 -and ($data.audit | Where-Object user_id -eq $restorer.user_id)) 'Audit actor missing'
Post-Api $admin "$path/move" @{destination=$author.id;reason='Исследование'} | Out-Null
Expect-Http 400 { Post-Api $admin "$path/move" @{destination=$author.id;reason='Повтор'} }
$transfer=(Get-Api $admin $path).movements[0].id
Post-Api $admin "$path/send" @{id=$transfer} | Out-Null
Post-Api $finder "$path/receive" @{id=$transfer} | Out-Null
Assert ((Get-Api $admin $path).object.current_organization_id -eq $author.organization_id) 'Transfer failed'
"OK: authorization, directory, registration, filters, changes, restoration, attachments, return, transfer and audit (object $id)"
