// EN, NL, FR, VI. The Chinese source is in the article. {n} preserves inline code.
const pixelGuide = {
  center: ['Help Center','Helpcentrum','Centre d’aide','Trung tâm trợ giúp'],
  category: ['Ad data / Customer events','Advertentiegegevens / Klantgebeurtenissen','Données publicitaires / Événements clients','Dữ liệu quảng cáo / Sự kiện khách hàng'],
  settings: ['Settings','Instellingen','Paramètres','Cài đặt'],
  title: ['Using custom pixels','Aangepaste pixels gebruiken','Utiliser un pixel personnalisé','Sử dụng pixel tùy chỉnh'],
  intro: [
    'Use JavaScript to subscribe to BestCheckout events during checkout and after purchase. Send data to tools not yet supported in Ad data. Under Customer events, choose Add custom pixel.',
    'Met JavaScript kun je je abonneren op BestCheckout-gebeurtenissen tijdens het afrekenen en na de aankoop. Stuur gegevens naar tools die Advertentiegegevens nog niet ondersteunt. Kies bij Klantgebeurtenissen voor Aangepaste pixel toevoegen.',
    'Abonnez-vous en JavaScript aux événements BestCheckout pendant la commande et après l’achat. Envoyez les données aux outils qui ne sont pas encore pris en charge dans Données publicitaires. Sous Événements clients, choisissez Ajouter un pixel personnalisé.',
    'Dùng JavaScript để đăng ký nhận sự kiện BestCheckout trong quá trình thanh toán và sau khi mua hàng. Bạn có thể gửi dữ liệu đến các công cụ chưa được hỗ trợ trong mục Dữ liệu quảng cáo. Trong Sự kiện khách hàng, chọn Thêm pixel tùy chỉnh.'
  ],
  warning: [
    'This advanced feature requires JavaScript knowledge. BestCheckout is not responsible for your use of custom pixels. You are responsible for legal compliance, consent, code security, troubleshooting and updates.',
    'Voor deze geavanceerde functie heb je kennis van JavaScript nodig. BestCheckout is niet verantwoordelijk voor je gebruik van aangepaste pixels. Je bent zelf verantwoordelijk voor naleving van de wet, toestemming, veilige code, het oplossen van problemen en updates.',
    'Cette fonctionnalité avancée nécessite des connaissances en JavaScript. BestCheckout décline toute responsabilité quant à votre utilisation des pixels personnalisés. Il vous incombe de respecter la loi, de recueillir le consentement, de sécuriser le code, de résoudre les problèmes et d’assurer les mises à jour.',
    'Tính năng nâng cao này đòi hỏi kiến thức về JavaScript. BestCheckout không chịu trách nhiệm về việc bạn sử dụng pixel tùy chỉnh. Bạn có trách nhiệm tuân thủ pháp luật, xin sự đồng ý, bảo đảm an toàn cho mã, xử lý lỗi và cập nhật mã.'
  ],
  duplicate: [
    'If you already send events to a destination through Ad data (Meta, GA4, GTM or Trybe, for example), do not send them there again with a custom pixel. Purchases could be counted twice.',
    'Stuur gebeurtenissen die je via Advertentiegegevens al naar bijvoorbeeld Meta, GA4, GTM of Trybe stuurt, niet nogmaals via een aangepaste pixel naar dezelfde bestemming. Anders kunnen aankopen dubbel tellen.',
    'Si une destination est déjà configurée dans Données publicitaires (Meta, GA4, GTM ou Trybe, par exemple), ne lui renvoyez pas les mêmes événements avec un pixel personnalisé. Les achats risqueraient d’être comptés deux fois.',
    'Nếu đã thiết lập nơi nhận trong Dữ liệu quảng cáo (ví dụ: Meta, GA4, GTM hoặc Trybe), đừng dùng pixel tùy chỉnh để gửi lại cùng sự kiện đến đó. Giao dịch có thể bị tính hai lần.'
  ],
  add: ['Add a custom pixel','Een aangepaste pixel toevoegen','Ajouter un pixel personnalisé','Thêm pixel tùy chỉnh'],
  open: ['Go to {path} and click Add custom pixel.','Ga naar {path} en klik op Aangepaste pixel toevoegen.','Accédez à {path} et cliquez sur Ajouter un pixel personnalisé.','Vào {path} rồi nhấp vào Thêm pixel tùy chỉnh.'],
  name: ['Enter a recognizable name, such as “Affiliate purchase tracking”.','Kies een herkenbare naam, bijvoorbeeld ‘Aankopen via partners’.','Saisissez un nom facile à reconnaître, par exemple « Suivi des achats affiliés ».','Nhập tên dễ nhận biết, ví dụ: “Theo dõi đơn hàng tiếp thị liên kết”.'],
  paste: [
    'Paste JavaScript into the code editor without {0} or {1} tags. If the provider gives you only a script URL, create a script element in JavaScript to load it.',
    'Plak JavaScript in het codeveld zonder {0}- of {1}-tags. Heb je alleen een script-URL gekregen? Maak dan met JavaScript een script-element om het script te laden.',
    'Collez le JavaScript sans balises {0} ni {1}. Si le prestataire fournit seulement une URL, créez un élément script en JavaScript pour charger le fichier.',
    'Dán JavaScript vào ô mã, không kèm thẻ {0} hoặc {1}. Nếu nhà cung cấp chỉ cho bạn URL của tập lệnh, hãy dùng JavaScript tạo phần tử script để tải tập lệnh.'
  ],
  required: [
    'Name and Tracking code are required. View event reference opens subscription examples in a new tab. Connect pixel is selected by default for new pixels. Saving publishes the code. Clear the checkbox first if you don’t want it to run yet.',
    'Naam en Trackingcode zijn verplicht. Klik op Gebeurtenissen bekijken om voorbeelden in een nieuw tabblad te openen. Pixel verbinden is standaard aangevinkt voor nieuwe pixels. Opslaan publiceert de code. Vink de optie eerst uit als je de code nog niet wilt uitvoeren.',
    'Le nom et le code de suivi sont obligatoires. Consulter la référence des événements ouvre des exemples d’abonnement dans un nouvel onglet. Pour un nouveau pixel, Connecter le pixel est coché par défaut. L’enregistrement publie le code. Décochez cette case au préalable pour éviter que le code ne s’exécute.',
    'Tên và Mã theo dõi là hai trường bắt buộc. Chọn Xem tài liệu sự kiện để mở ví dụ đăng ký trong thẻ mới. Mặc định, ô Kết nối pixel được chọn khi tạo pixel. Khi lưu, mã sẽ được xuất bản. Hãy bỏ chọn trước khi lưu nếu chưa muốn chạy mã.'
  ],
  listAlt: ['Customer events showing enabled and disabled pixels','Klantgebeurtenissen met ingeschakelde en uitgeschakelde pixels','Liste des pixels activés et désactivés dans Événements clients','Danh sách pixel đã bật và đã tắt trong Sự kiện khách hàng'],
  listCaption: ['Green means Enabled and gray means Disabled. Only enabled pixels run.','Groen betekent Ingeschakeld, grijs betekent Uitgeschakeld. Alleen ingeschakelde pixels worden uitgevoerd.','Le vert indique un pixel activé et le gris un pixel désactivé. Seuls les pixels activés s’exécutent.','Màu xanh lá biểu thị Đã bật, màu xám biểu thị Đã tắt. Chỉ pixel đã bật mới chạy.'],
  dialogAlt: ['Add custom pixel dialog with Name, Tracking code, Connect pixel, Cancel and Save','Venster Aangepaste pixel toevoegen met Naam, Trackingcode, Pixel verbinden, Annuleren en Opslaan','Fenêtre Ajouter un pixel personnalisé : nom, code de suivi, Connecter le pixel, Annuler et Enregistrer','Hộp thoại Thêm pixel tùy chỉnh với Tên, Mã theo dõi, Kết nối pixel, Hủy và Lưu'],
  dialogCaption: [
    'Connect pixel determines whether the pixel is enabled when you save. Canceling or closing the dialog discards your changes.',
    'Pixel verbinden bepaalt of de pixel bij het opslaan wordt ingeschakeld. Als je annuleert of het venster sluit, gaan je wijzigingen verloren.',
    'Connecter le pixel détermine si le pixel est activé à l’enregistrement. Si vous annulez ou fermez la fenêtre, les modifications sont perdues.',
    'Ô Kết nối pixel quyết định pixel có được bật khi lưu hay không. Nếu bạn hủy hoặc đóng hộp thoại, các thay đổi sẽ không được lưu.'
  ],
  sdk: [
    'A third-party pixel usually has two parts: load and initialize the provider’s SDK, then subscribe to BestCheckout events and pass the data to the SDK. The SDK does not receive events automatically.',
    'Een externe pixel bestaat meestal uit twee delen: laad en initialiseer de SDK van de aanbieder, abonneer je vervolgens op BestCheckout-gebeurtenissen en geef de gegevens door aan de SDK. De SDK ontvangt gebeurtenissen niet automatisch.',
    'Un pixel tiers comporte généralement deux parties : chargez et initialisez le SDK du prestataire, puis abonnez-vous aux événements BestCheckout et transmettez les données au SDK. Le SDK ne reçoit pas les événements automatiquement.',
    'Pixel bên thứ ba thường có hai phần: tải và khởi tạo SDK của nhà cung cấp, sau đó đăng ký nhận sự kiện BestCheckout và chuyển dữ liệu cho SDK. SDK không tự nhận sự kiện.'
  ],
  replace: ['Replace {0} with the URL from the provider’s documentation.','Vervang {0} door de URL uit de documentatie van de aanbieder.','Remplacez {0} par l’URL indiquée dans la documentation du prestataire.','Thay {0} bằng URL trong tài liệu của nhà cung cấp.'],
  events: ['Available events','Beschikbare gebeurtenissen','Événements disponibles','Các sự kiện có thể đăng ký'],
  reference: ['View event reference: fields, subscription code and sample data for all 8 events ↗','Bekijk de velden, abonnementscode en voorbeeldgegevens voor alle 8 gebeurtenissen ↗','Consulter la référence des 8 événements : champs, code d’abonnement et exemples de données ↗','Xem tài liệu về 8 sự kiện: các trường, mã đăng ký và dữ liệu mẫu ↗'],
  syntax: [
    'Use the same syntax for every event: {0}. Use the BestCheckout ID below, not the provider’s event name. The trigger and callback fields vary by event. For example, read {1} for shipping and {2} for purchases. Not every event has an order number.',
    'De syntaxis is voor elke gebeurtenis gelijk: {0}. Gebruik de BestCheckout-ID uit de tabel, niet de gebeurtenisnaam van de aanbieder. De trigger en de velden in de callback verschillen per gebeurtenis. Lees bijvoorbeeld {1} voor verzending en {2} voor aankopen. Niet elke gebeurtenis heeft een ordernummer.',
    'La syntaxe est identique pour chaque événement : {0}. Utilisez l’ID BestCheckout du tableau, pas le nom de l’événement chez le prestataire. Le déclencheur et les champs de la fonction de rappel varient. Lisez par exemple {1} pour la livraison et {2} pour les achats. Certains événements n’ont pas de numéro de commande.',
    'Cú pháp đăng ký giống nhau cho mọi sự kiện: {0}. Dùng ID BestCheckout trong bảng, không dùng tên sự kiện của nhà cung cấp. Thời điểm kích hoạt và các trường trong hàm gọi lại tùy thuộc vào sự kiện. Ví dụ: đọc {1} cho vận chuyển và {2} cho giao dịch mua. Không phải sự kiện nào cũng có mã đơn hàng.'
  ],
  scope: [
    'Custom pixels can only subscribe to BestCheckout checkout and post-purchase events. Your store theme or apps handle product views and additions to the cart on the storefront.',
    'Aangepaste pixels ondersteunen alleen BestCheckout-gebeurtenissen tijdens het afrekenen en na aankoop. Je winkelthema of apps registreren productweergaven en toevoegingen aan de winkelwagen.',
    'Les pixels personnalisés ne peuvent suivre que les événements BestCheckout pendant la commande et après l’achat. Les consultations de produits et les ajouts au panier relèvent du thème ou des applications de la boutique.',
    'Pixel tùy chỉnh chỉ đăng ký được sự kiện BestCheckout trong quá trình thanh toán và sau khi mua. Giao diện hoặc ứng dụng của cửa hàng phụ trách việc theo dõi lượt xem sản phẩm và thao tác thêm vào giỏ hàng.'
  ],
  object: [
    'Each event contains {0} (event ID), {1} (time of occurrence) and {2} (event-specific data).',
    'Elke gebeurtenis bevat {0} (gebeurtenis-ID), {1} (tijdstip) en {2} (gegevens van deze gebeurtenis).',
    'Chaque événement contient {0} (ID de l’événement), {1} (horodatage) et {2} (données propres à l’événement).',
    'Mỗi sự kiện có {0} (ID sự kiện), {1} (thời điểm kích hoạt) và {2} (dữ liệu của sự kiện).'
  ],
  event: ['Event name / ID','Naam / ID','Nom / ID de l’événement','Tên / ID sự kiện'],
  when: ['When it fires','Wanneer de gebeurtenis plaatsvindt','Déclenchement','Thời điểm kích hoạt'],
  fields: ['Commonly used fields','Veelgebruikte velden','Champs courants','Các trường thường dùng'],
  action: ['Offer view fields plus {0}','Velden van de weergave plus {0}','Champs de l’affichage de l’offre et {0}','Các trường của sự kiện hiển thị ưu đãi và {0}'],
  stage: [
    '{0} identifies the purchase stage: {1} (initial purchase), {2} (upsell) or {3} (downsell).',
    '{0} geeft de aankoopfase aan: {1} (oorspronkelijke aankoop), {2} (upsell) of {3} (downsell).',
    '{0} indique l’étape de l’achat : {1} (achat initial), {2} (vente incitative) ou {3} (offre de repli).',
    '{0} cho biết giai đoạn mua hàng: {1} (đơn gốc), {2} (mua thêm theo ưu đãi upsell) hoặc {3} (mua thêm theo ưu đãi downsell).'
  ],
  dedup: [
    '{0} is empty for the initial purchase. For an additional purchase, {1} is the initial order number and {2} is the new order number. Deduplicate retries by {3} at the destination. Count the two orders separately. Accepting an offer is not a purchase.',
    'Bij de oorspronkelijke aankoop is {0} leeg. Bij een extra aankoop bevat {1} het oorspronkelijke ordernummer en {2} het nieuwe ordernummer. Ontdubbel herhaalde meldingen bij de ontvanger op basis van {3}. Tel beide bestellingen apart. Een aanbieding accepteren is geen aankoop.',
    'Pour l’achat initial, {0} est vide. Pour un achat supplémentaire, {1} contient le numéro de commande initial et {2} le nouveau numéro. Dédupliquez les envois répétés à destination avec {3}. Comptez les commandes séparément. Accepter une offre n’est pas un achat.',
    '{0} để trống với đơn gốc. Với đơn mua thêm, {1} là mã đơn gốc và {2} là mã đơn mới. Dùng {3} để loại bỏ dữ liệu gửi trùng ở phía nhận. Tính riêng hai đơn. Chấp nhận ưu đãi chưa phải là mua hàng thành công.'
  ],
  amount: [
    'During checkout, {0} is the amount at that step. For offers it is the quoted price, not revenue. For purchases it is the amount paid for that order only, excluding the initial order for additional purchases.',
    'Tijdens het afrekenen is {0} het bedrag bij die stap. Bij aanbiedingen is het de aangeboden prijs, geen omzet. Bij aankopen is het alleen het betaalde bedrag van die bestelling. Een extra aankoop bevat dus niet het oorspronkelijke bestelbedrag.',
    'Pendant la commande, {0} correspond au montant à cette étape. Pour une offre, il s’agit du prix proposé, pas d’un revenu. Pour un achat, seul le montant payé pour cette commande est indiqué. Un achat supplémentaire exclut donc le montant de la commande initiale.',
    'Trong quá trình thanh toán, {0} là số tiền ở bước hiện tại. Với ưu đãi, đây là giá đề xuất, không phải doanh thu. Với giao dịch mua, đây là số tiền thực trả riêng cho đơn đó. Đơn mua thêm không bao gồm giá trị đơn gốc.'
  ],
  one: ['Subscribe to one event','Je op één gebeurtenis abonneren','S’abonner à un événement','Đăng ký một sự kiện'],
  read: ['Read the order number, currency and amount after payment succeeds:','Lees na een geslaagde betaling het ordernummer, de valuta en het bedrag uit:','Une fois le paiement effectué, récupérez le numéro de commande, la devise et le montant :','Sau khi thanh toán thành công, đọc mã đơn hàng, loại tiền và số tiền:'],
  map: ['Map these fields to the provider’s event as documented.','Koppel deze velden aan de gebeurtenis volgens de documentatie van de aanbieder.','Associez ces champs à l’événement du prestataire selon sa documentation.','Ánh xạ các trường trên vào sự kiện theo tài liệu của nhà cung cấp.'],
  callback: [
    'The subscription determines when the code runs. The callback determines how to process the data. Check the fields with {0} before switching to the provider’s SDK method.',
    'Het abonnement bepaalt wanneer de code wordt uitgevoerd. De callback bepaalt hoe de gegevens worden verwerkt. Controleer de velden met {0} voordat je de methode uit de SDK gebruikt.',
    'L’abonnement détermine quand le code s’exécute. La fonction de rappel détermine comment traiter les données. Vérifiez les champs avec {0} avant de passer à la méthode du SDK.',
    'Việc đăng ký xác định khi nào mã chạy. Hàm gọi lại xác định cách xử lý dữ liệu. Dùng {0} để kiểm tra các trường trước khi chuyển sang phương thức gửi của SDK.'
  ],
  many: ['Use one snippet per destination','Eén codefragment per bestemming','Un extrait de code par destination','Một đoạn mã cho mỗi nơi nhận'],
  perTool: [
    'Create one custom pixel per tool and subscribe only to the events the provider requires. For sales tracking, {0} is usually enough. Don’t subscribe to all eight events by default or create a separate pixel for each event.',
    'Maak één aangepaste pixel per tool en abonneer je alleen op de vereiste gebeurtenissen. Voor verkopen volstaat meestal {0}. Abonneer je niet standaard op alle acht gebeurtenissen en maak geen aparte pixel per gebeurtenis.',
    'Créez un seul pixel personnalisé par outil et abonnez-vous uniquement aux événements requis. Pour suivre les ventes, {0} suffit généralement. Évitez de vous abonner systématiquement aux huit événements ou de créer un pixel par événement.',
    'Tạo một pixel tùy chỉnh cho mỗi công cụ và chỉ đăng ký những sự kiện nhà cung cấp yêu cầu. Để theo dõi giao dịch, thường chỉ cần {0}. Không cần đăng ký cả tám sự kiện hoặc tạo riêng một pixel cho từng sự kiện.'
  ],
  repeated: [
    'Multiple pixels for the same tool can load its SDK repeatedly and report a purchase twice. Add another {0} call to the same snippet only if the provider also needs events such as checkout started or payment information.',
    'Meerdere pixels voor dezelfde tool kunnen de SDK meermaals laden en een aankoop dubbel melden. Voeg alleen een extra aanroep van {0} aan dezelfde code toe als de aanbieder ook het begin van het afrekenen of de betaalgegevens nodig heeft.',
    'Plusieurs pixels pour le même outil peuvent charger plusieurs fois le SDK et signaler un achat en double. Ajoutez un autre appel à {0} dans le même extrait uniquement si le prestataire demande aussi le début du passage en caisse ou les informations de paiement, par exemple.',
    'Nhiều pixel cho cùng một công cụ có thể tải SDK nhiều lần và gửi trùng giao dịch. Chỉ thêm lệnh gọi {0} vào cùng đoạn mã nếu nhà cung cấp còn yêu cầu sự kiện như bắt đầu thanh toán hoặc thông tin thanh toán.'
  ],
  queue: [
    'This example only logs data for verification. When integrating, initialize the browser SDK once as documented. Loading a script asynchronously does not mean the SDK is ready. Register subscriptions first, then use the provider’s ready callback or queue to send only the required fields.',
    'Dit voorbeeld schrijft alleen gegevens naar de console. Initialiseer de browser-SDK één keer volgens de documentatie. Na asynchroon laden is de SDK niet meteen klaar. Registreer eerst de abonnementen. Gebruik daarna de callback of wachtrij van de aanbieder om alleen de vereiste velden te versturen zodra de SDK klaar is.',
    'Cet exemple affiche uniquement les données dans la console. Initialisez le SDK du navigateur une seule fois selon la documentation. Un chargement asynchrone ne garantit pas que le SDK est prêt. Enregistrez d’abord les abonnements, puis utilisez la fonction de rappel de disponibilité ou la file d’attente du prestataire pour envoyer uniquement les champs requis.',
    'Ví dụ này chỉ ghi nhật ký để kiểm tra dữ liệu. Khi tích hợp, khởi tạo SDK trình duyệt một lần theo tài liệu. Tải tập lệnh bất đồng bộ không có nghĩa là SDK đã sẵn sàng. Đăng ký sự kiện trước, sau đó dùng hàm gọi lại khi SDK sẵn sàng hoặc hàng đợi của nhà cung cấp để chỉ gửi các trường bắt buộc.'
  ],
  optional: ['Add this only if the provider also requires the checkout started event.','Voeg dit alleen toe als de aanbieder ook het begin van het afrekenen wil volgen.','À ajouter uniquement si le prestataire demande aussi le début du passage en caisse.','Chỉ thêm phần này nếu nhà cung cấp còn yêu cầu sự kiện bắt đầu thanh toán.'],
  defaultEvent: ['For sales reporting only, subscribe to {0}. It includes additional purchases. Distinguish them by {1}.','Voor alleen verkooprapportage volstaat {0}. Daar vallen ook extra aankopen onder. Onderscheid ze met {1}.','Pour suivre uniquement les ventes, abonnez-vous à {0}. Cet événement couvre aussi les achats supplémentaires. Distinguez-les avec {1}.','Nếu chỉ báo cáo giao dịch thành công, hãy đăng ký {0}. Sự kiện này bao gồm cả đơn mua thêm. Dùng {1} để phân biệt.'],
  two: [
    'Use two pixels only for two different tools, each with its own SDK. For example, an affiliate platform may track purchases and a funnel tool may also track checkout starts.',
    'Gebruik twee pixels alleen voor twee verschillende tools, elk met een eigen SDK. Een partnerplatform volgt bijvoorbeeld aankopen en een tool voor trechteranalyse ook het begin van het afrekenen.',
    'Réservez deux pixels à deux outils différents, chacun avec son propre SDK. Par exemple, une plateforme d’affiliation suit les achats et un outil d’analyse du tunnel suit aussi le début du passage en caisse.',
    'Chỉ tạo hai pixel cho hai công cụ khác nhau, mỗi pixel khởi tạo SDK riêng. Ví dụ: nền tảng tiếp thị liên kết theo dõi giao dịch mua, còn công cụ phân tích phễu theo dõi cả bước bắt đầu thanh toán.'
  ],
  channels: [
    'Use Ad data for Meta, GA4, GTM and Trybe. Don’t send the same events again through a custom pixel.',
    'Gebruik Advertentiegegevens voor Meta, GA4, GTM en Trybe. Stuur dezelfde gebeurtenissen niet nogmaals via een aangepaste pixel.',
    'Utilisez Données publicitaires pour Meta, GA4, GTM et Trybe. Ne renvoyez pas les mêmes événements avec un pixel personnalisé.',
    'Dùng Dữ liệu quảng cáo cho Meta, GA4, GTM và Trybe. Không gửi lại các sự kiện đó qua pixel tùy chỉnh.'
  ],
  enable: ['Saving publishes the pixel','Opslaan publiceert de pixel','L’enregistrement publie le pixel','Lưu là xuất bản pixel'],
  checked: ['Connect pixel is selected by default for new pixels. Editing keeps the current setting.','Pixel verbinden is standaard aangevinkt voor nieuwe pixels. Bij bewerken blijft de huidige instelling behouden.','Connecter le pixel est coché par défaut à la création. La modification conserve le réglage actuel.','Mặc định, ô Kết nối pixel được chọn khi tạo mới. Khi chỉnh sửa, trạng thái hiện tại được giữ nguyên.'],
  on: [
    'With the box selected, saving publishes and enables the new version as soon as it passes the syntax check. It replaces the previous version.',
    'Als de optie is aangevinkt, wordt de nieuwe versie na een geslaagde syntaxiscontrole bij het opslaan gepubliceerd en ingeschakeld. Deze vervangt de vorige versie.',
    'Si la case est cochée, l’enregistrement publie et active la nouvelle version dès que la syntaxe est validée. Elle remplace la précédente.',
    'Nếu ô được chọn, khi lưu, phiên bản mới sẽ được xuất bản và bật ngay khi vượt qua bước kiểm tra cú pháp, thay thế phiên bản trước.'
  ],
  off: [
    'With the box cleared, saving still publishes the new version, but it is disabled. The previous version stops running immediately.',
    'Ook als de optie is uitgevinkt, wordt de nieuwe versie bij het opslaan gepubliceerd, maar blijft deze uitgeschakeld. De vorige versie stopt meteen.',
    'Si la case est décochée, l’enregistrement publie aussi la nouvelle version, mais elle reste désactivée. L’ancienne version cesse immédiatement de s’exécuter.',
    'Nếu bỏ chọn, khi lưu, phiên bản mới vẫn được xuất bản nhưng ở trạng thái Đã tắt. Phiên bản trước ngừng chạy ngay lập tức.'
  ],
  toggle: [
    'In the list, Enable checks the syntax and starts the pixel immediately if it passes. Disable stops it immediately without deleting the code. Deleting a pixel requires confirmation.',
    'In de lijst controleert Inschakelen de syntaxis en start de pixel meteen als de code geldig is. Uitschakelen stopt de pixel direct en bewaart de code. Verwijderen vereist bevestiging.',
    'Dans la liste, Activer vérifie la syntaxe et démarre immédiatement le pixel si elle est valide. Désactiver arrête immédiatement le pixel sans effacer le code. La suppression nécessite une confirmation.',
    'Trong danh sách, chọn Bật để kiểm tra cú pháp và chạy pixel ngay nếu hợp lệ. Chọn Tắt để dừng ngay mà vẫn giữ mã. Bạn phải xác nhận trước khi xóa pixel.'
  ],
  enter: [
    'Pressing Enter in Name works like Save and respects the Connect pixel setting. Follow the red prompts below any empty required fields.',
    'Enter in het veld Naam werkt net als Opslaan en volgt de instelling van Pixel verbinden. Vul ontbrekende velden in volgens de rode meldingen eronder.',
    'Appuyer sur Entrée dans le champ Nom revient à cliquer sur Enregistrer et respecte le choix Connecter le pixel. Suivez les indications en rouge sous les champs obligatoires vides.',
    'Nhấn Enter trong ô Tên tương đương với nhấp vào Lưu và áp dụng trạng thái của ô Kết nối pixel. Điền các trường còn trống theo hướng dẫn màu đỏ bên dưới.'
  ],
  orange: [
    'The orange warning about missing subscriptions does not prevent saving or enabling. Initialization alone does not trigger event callbacks.',
    'De oranje waarschuwing over ontbrekende abonnementen blokkeert opslaan of inschakelen niet. Alleen initialiseren levert geen callbacks voor gebeurtenissen op.',
    'L’avertissement orange signalant l’absence d’abonnement ne bloque ni l’enregistrement ni l’activation. L’initialisation seule ne déclenche aucun rappel d’événement.',
    'Cảnh báo màu cam khi chưa đăng ký sự kiện không ngăn bạn lưu hoặc bật pixel. Nếu chỉ khởi tạo SDK, bạn sẽ không nhận được lệnh gọi lại từ sự kiện.'
  ],
  test: ['Testing','Testen','Tests','Kiểm tra'],
  testTitle: ['Test delivery in the Console and Network panels','Verzending testen met de console en het netwerkpaneel','Vérifier les envois dans les panneaux Console et Réseau','Kiểm tra việc gửi dữ liệu trong bảng điều khiển và bảng mạng'],
  tools: [
    'BestCheckout has no separate testing extension. After enabling the pixel, use your browser’s developer tools. Check the Console for code execution and Network for outgoing requests.',
    'BestCheckout biedt geen aparte testextensie. Gebruik na het inschakelen de ontwikkelaarstools van je browser. Controleer in de console of de code draait en in het netwerkpaneel of er verzoeken worden verzonden.',
    'BestCheckout ne fournit pas d’extension de test. Après activation, ouvrez les outils de développement du navigateur. Vérifiez l’exécution du code dans la console et les requêtes sortantes dans le panneau Réseau.',
    'BestCheckout không cung cấp tiện ích kiểm tra riêng. Sau khi bật pixel, hãy dùng công cụ dành cho nhà phát triển của trình duyệt. Xem bảng điều khiển để kiểm tra mã có chạy không và bảng mạng để kiểm tra yêu cầu gửi đi.'
  ],
  trial: [
    'Complete a test checkout in Chrome or Edge using a test payment. Never use a real customer’s order.',
    'Doorloop het afrekenen in Chrome of Edge met een testbetaling. Gebruik nooit een echte klantbestelling.',
    'Passez une commande de test dans Chrome ou Edge avec un paiement de test. N’utilisez jamais la commande réelle d’un client.',
    'Hoàn tất một đơn thử nghiệm trên Chrome hoặc Edge bằng phương thức thanh toán thử nghiệm. Không dùng đơn hàng thật của khách.'
  ],
  check: ['1. Check that the pixel is enabled','1. Controleer of de pixel is ingeschakeld','1. Vérifiez que le pixel est activé','1. Kiểm tra xem pixel đã bật chưa'],
  status: ['Go to {path} and check that the pixel is marked Enabled.','Ga naar {path} en controleer of de status Ingeschakeld is.','Dans {path}, vérifiez que le pixel est indiqué comme activé.','Vào {path} và kiểm tra xem pixel có ở trạng thái Đã bật không.'],
  console: ['2. Open the console','2. Open de console','2. Ouvrez la console','2. Mở bảng điều khiển'],
  visit: ['Start a new BestCheckout session from your store.','Start vanuit je winkel een nieuwe afrekensessie in BestCheckout.','Depuis votre boutique, démarrez une nouvelle session de passage en caisse BestCheckout.','Từ cửa hàng, bắt đầu phiên thanh toán BestCheckout mới.'],
  keys: ['Press {0} (or {1} on Mac) to open developer tools.','Druk op {0} (of {1} op een Mac) om de ontwikkelaarstools te openen.','Appuyez sur {0} (ou {1} sur Mac) pour ouvrir les outils de développement.','Nhấn {0} (hoặc {1} trên máy Mac) để mở công cụ dành cho nhà phát triển.'],
  tab: ['Open Console and enable Preserve log.','Open Console en schakel Preserve log in.','Ouvrez la console et activez Conserver le journal (Preserve log).','Mở Console và bật Preserve log (Giữ nhật ký).'],
  keyword: ['Filter by a keyword from your logs, such as {0}.','Filter op een trefwoord uit je logberichten, bijvoorbeeld {0}.','Filtrez les messages avec un mot-clé de votre code, par exemple {0}.','Lọc theo từ khóa trong nhật ký, ví dụ: {0}.'],
  task: ['Your action','Je actie','Votre action','Thao tác'],
  expected: ['Console output if subscribed and logging','Uitvoer bij een abonnement met logboekregistratie','Affichage si vous êtes abonné et consignez les événements','Kết quả nếu đã đăng ký và ghi nhật ký'],
  start: ['Open checkout successfully','De afrekenpagina openen','Accéder à la page de commande','Vào trang thanh toán thành công'],
  contact: ['Save contact information','Contactgegevens opslaan','Enregistrer les coordonnées','Lưu thông tin liên hệ'],
  shipping: ['Save the shipping method','De verzendmethode opslaan','Enregistrer le mode de livraison','Lưu phương thức vận chuyển'],
  payment: ['Save the payment method','De betaalmethode opslaan','Enregistrer le moyen de paiement','Lưu phương thức thanh toán'],
  view: ['See a post-purchase offer','Een aanbieding na aankoop zien','Voir une offre après achat','Xem ưu đãi sau mua'],
  decision: ['Accept or decline an offer','Een aanbieding accepteren of weigeren','Accepter ou refuser une offre','Chấp nhận hoặc từ chối ưu đãi'],
  or: ['{0} or {1}','{0} of {1}','{0} ou {1}','{0} hoặc {1}'],
  paid: ['Complete payment successfully','De betaling afronden','Finaliser le paiement','Thanh toán thành công'],
  purchase: ['{0} with {1} and {2}','{0} met {1} en {2}','{0} avec {1} et {2}','{0} với {1} và {2}'],
  errors: [
    'For red errors, follow the stack trace to check syntax, field names and SDK loading. If no messages appear, check whether the pixel is enabled, you subscribed to the event and you reached the corresponding step.',
    'Volg bij rode fouten de stacktrace en controleer de syntaxis, veldnamen en het laden van de SDK. Zie je niets? Controleer of de pixel is ingeschakeld, je op de gebeurtenis bent geabonneerd en je de juiste stap hebt bereikt.',
    'En cas d’erreur en rouge, consultez la pile d’appels pour vérifier la syntaxe, les noms de champs et le chargement du SDK. Si rien ne s’affiche, vérifiez l’activation du pixel, l’abonnement et l’étape atteinte.',
    'Nếu có lỗi màu đỏ, xem ngăn xếp lời gọi để kiểm tra cú pháp, tên trường và việc tải SDK. Nếu không thấy nhật ký, hãy kiểm tra xem pixel đã bật, sự kiện đã được đăng ký và bạn đã đến đúng bước chưa.'
  ],
  log: ['Start with just {0} in the callback. Verify the event and fields before replacing it with the provider’s reporting method.','Begin met alleen {0} in de callback. Controleer de gebeurtenis en velden voordat je dit vervangt door de verzendmethode van de aanbieder.','Commencez par {0} seul dans la fonction de rappel. Vérifiez l’événement et les champs avant de le remplacer par la méthode d’envoi du prestataire.','Ban đầu chỉ dùng {0} trong hàm gọi lại. Xác nhận sự kiện và các trường trước khi thay bằng phương thức gửi của nhà cung cấp.'],
  network: ['3. Open the Network panel','3. Open het netwerkpaneel','3. Ouvrez le panneau Réseau','3. Mở bảng mạng'],
  netTab: ['Select Network in developer tools.','Kies Netwerk in de ontwikkelaarstools.','Sélectionnez Réseau dans les outils de développement.','Chọn Mạng (Network) trong công cụ dành cho nhà phát triển.'],
  preserve: [
    'Select Preserve log to keep requests when moving to a post-purchase or thank you page.',
    'Vink Logboek behouden aan om verzoeken te bewaren bij de overgang naar een aanbieding na aankoop of de bedankpagina.',
    'Cochez Conserver le journal pour garder les requêtes lors du passage à une page après achat ou à la page de remerciement.',
    'Chọn Giữ nhật ký (Preserve log) để không mất dữ liệu khi chuyển sang trang sau mua hoặc trang cảm ơn.'
  ],
  domain: ['Filter by the provider’s domain or part of its documented reporting URL.','Filter op het domein van de aanbieder of een deel van de verzend-URL uit de documentatie.','Filtrez par domaine du prestataire ou par une partie de l’URL d’envoi indiquée dans sa documentation.','Lọc theo tên miền hoặc một phần URL nhận dữ liệu trong tài liệu của nhà cung cấp.'],
  repeat: ['Repeat the action that triggers the event.','Herhaal de actie die de gebeurtenis activeert.','Répétez l’action qui déclenche l’événement.','Lặp lại thao tác kích hoạt sự kiện.'],
  request: [
    'Check that the SDK loaded successfully (for example, HTTP 200) and that the request followed the correct action. Open the request and compare its amount, currency and order number with {0}.',
    'Controleer of de SDK is geladen (bijvoorbeeld HTTP 200) en of het verzoek na de juiste actie is verzonden. Open het verzoek en vergelijk het bedrag, de valuta en het ordernummer met {0}.',
    'Vérifiez le chargement du SDK (par exemple, HTTP 200) et l’envoi de la requête après l’action prévue. Ouvrez la requête et comparez le montant, la devise et le numéro de commande avec {0}.',
    'Kiểm tra xem SDK đã tải thành công (ví dụ: HTTP 200) và yêu cầu đã được gửi sau đúng thao tác chưa. Mở yêu cầu rồi đối chiếu số tiền, loại tiền và mã đơn hàng với {0}.'
  ],
  receipt: [
    'Network only shows what the browser sent. Verify receipt and attribution in the provider’s event manager or real-time reports.',
    'Het netwerkpaneel laat alleen zien wat de browser heeft verzonden. Controleer ontvangst en toeschrijving in het gebeurtenisbeheer of de realtime rapporten van de aanbieder.',
    'Le panneau Réseau indique uniquement ce que le navigateur a envoyé. Vérifiez la réception et l’attribution dans le gestionnaire d’événements ou les rapports en temps réel du prestataire.',
    'Bảng mạng chỉ cho biết trình duyệt đã gửi gì. Kiểm tra việc tiếp nhận và phân bổ chuyển đổi trong trình quản lý sự kiện hoặc báo cáo thời gian thực của nhà cung cấp.'
  ],
  results: ['4. Interpret the results','4. Beoordeel de resultaten','4. Interprétez les résultats','4. Đọc kết quả'],
  symptom: ['What you see','Wat je ziet','Observation','Hiện tượng'],
  meaning: ['What it means','Betekenis','Signification','Ý nghĩa'],
  next: ['Next step','Volgende stap','Action recommandée','Bước tiếp theo'],
  output: ['Event name and {0} in the console','Naam van de gebeurtenis en {0} in de console','Nom de l’événement et {0} dans la console','Tên sự kiện và {0} trong bảng điều khiển'],
  ran: ['The callback received the BestCheckout event and ran.','De callback heeft de BestCheckout-gebeurtenis ontvangen en is uitgevoerd.','La fonction de rappel a reçu l’événement BestCheckout et s’est exécutée.','Hàm gọi lại đã nhận sự kiện BestCheckout và chạy.'],
  match: ['Map fields to the provider’s SDK.','Koppel de velden aan de SDK van de aanbieder.','Associez les champs à ceux du SDK du prestataire.','Ánh xạ các trường vào SDK của nhà cung cấp.'],
  red: ['Console error, no request to the provider','Consolefout, geen verzoek naar de aanbieder','Erreur dans la console, aucune requête au prestataire','Bảng điều khiển báo lỗi, không có yêu cầu gửi đến nhà cung cấp'],
  failed: ['The code failed or the SDK did not load.','De code is mislukt of de SDK is niet geladen.','Le code a échoué ou le SDK ne s’est pas chargé.','Mã gặp lỗi hoặc SDK chưa tải được.'],
  fix: ['Fix the error, then check the script URL.','Los de fout op en controleer daarna de script-URL.','Corrigez l’erreur, puis vérifiez l’URL du script.','Sửa lỗi rồi kiểm tra URL của tập lệnh.'],
  sent: ['No console errors, request sent','Geen consolefouten, verzoek verzonden','Aucune erreur dans la console, requête envoyée','Không có lỗi trong bảng điều khiển, đã gửi yêu cầu'],
  browser: ['The browser sent the data.','De browser heeft de gegevens verzonden.','Le navigateur a envoyé les données.','Trình duyệt đã gửi dữ liệu.'],
  confirm: ['Confirm receipt on the provider’s platform.','Controleer de ontvangst bij de aanbieder.','Vérifiez la réception sur la plateforme du prestataire.','Xác nhận dữ liệu đã đến nền tảng của nhà cung cấp.'],
  absent: ['Event logged, no request to the provider','Gebeurtenis gelogd, geen verzoek naar de aanbieder','Événement enregistré dans la console, aucune requête au prestataire','Đã ghi nhật ký sự kiện nhưng không có yêu cầu gửi đến nhà cung cấp'],
  blocked: ['The send method was not called or the browser blocked it.','De verzendmethode is niet aangeroepen of de browser heeft het verzoek geblokkeerd.','La méthode d’envoi n’a pas été appelée ou le navigateur a bloqué la requête.','Chưa gọi phương thức gửi hoặc trình duyệt đã chặn yêu cầu.'],
  blocker: ['Check the SDK call in the callback and any ad blockers.','Controleer de SDK-aanroep in de callback en eventuele advertentieblokkers.','Vérifiez l’appel au SDK dans la fonction de rappel et les bloqueurs de publicité.','Kiểm tra lệnh gọi SDK trong hàm gọi lại và các tiện ích chặn quảng cáo.'],
  missing: ['No data on the provider’s platform','Geen gegevens bij de aanbieder','Aucune donnée chez le prestataire','Nền tảng của nhà cung cấp không có dữ liệu'],
  reject: ['The request may have been rejected or fields may be invalid.','Het verzoek is mogelijk geweigerd of de velden zijn ongeldig.','La requête a pu être rejetée ou les champs sont incorrects.','Yêu cầu có thể đã bị từ chối hoặc các trường không hợp lệ.'],
  compare: ['Check the pixel ID, event name and required parameters against the provider’s documentation.','Controleer de pixel-ID, de naam van de gebeurtenis en de verplichte parameters aan de hand van de documentatie.','Vérifiez l’ID du pixel, le nom de l’événement et les paramètres requis dans la documentation du prestataire.','Đối chiếu ID pixel, tên sự kiện và tham số bắt buộc với tài liệu của nhà cung cấp.'],
  limits: ['Limitations','Beperkingen','Limites','Các giới hạn'],
  privacy: [
    'Pixels run in the browser. Use only identifiers approved for public use. Never paste private API keys or server tokens. Read data from {0}. Never read or send payment card details from the checkout form.',
    'Pixels draaien in de browser. Gebruik alleen identificatiecodes die openbaar mogen zijn. Plak nooit geheime API-sleutels of servertokens. Lees gegevens uit {0}. Lees of verstuur nooit betaalkaartgegevens uit het afrekenformulier.',
    'Les pixels s’exécutent dans le navigateur. Utilisez uniquement des identifiants autorisés à être publics. Ne collez jamais de clés API privées ni de jetons serveur. Utilisez {0} sans lire ni transmettre les données de carte bancaire du formulaire de paiement.',
    'Pixel chạy trong trình duyệt. Chỉ dùng mã định danh được phép công khai. Không dán khóa API riêng tư hoặc mã thông báo máy chủ. Lấy dữ liệu từ {0}. Không đọc hoặc gửi thông tin thẻ từ biểu mẫu thanh toán.'
  ],
  onlyJs: ['Paste JavaScript only. HTML, image pixels and {0} are not supported.','Plak alleen JavaScript. HTML, afbeeldingspixels en {0} worden niet ondersteund.','Collez uniquement du JavaScript. Le HTML, les pixels image et {0} ne sont pas pris en charge.','Chỉ dán JavaScript. Không hỗ trợ HTML, pixel dạng ảnh hoặc {0}.'],
  dom: [
    'Custom pixels run on checkout and post-purchase pages. They cannot access the DOM of other store pages or modify the checkout form.',
    'Aangepaste pixels draaien tijdens het afrekenen en op pagina’s na aankoop. Ze hebben geen toegang tot de DOM van andere winkelpagina’s en kunnen het afrekenformulier niet wijzigen.',
    'Les pixels personnalisés s’exécutent pendant la commande et sur les pages après achat. Ils ne peuvent ni lire le DOM des autres pages de la boutique ni modifier le formulaire de paiement.',
    'Pixel tùy chỉnh chạy trên trang thanh toán và trang sau mua. Pixel không thể đọc DOM của các trang khác trong cửa hàng hoặc chỉnh sửa biểu mẫu thanh toán.'
  ],
  consent: [
    'Before loading a third-party SDK, confirm that the provider allows checkout use and meet all privacy and consent requirements.',
    'Controleer voor het laden van een externe SDK of de aanbieder gebruik bij het afrekenen toestaat. Houd je aan de privacy- en toestemmingsvereisten.',
    'Avant de charger un SDK tiers, vérifiez que son utilisation est autorisée pendant la commande et respectez les exigences de confidentialité et de consentement.',
    'Trước khi tải SDK bên thứ ba, hãy xác nhận nhà cung cấp cho phép dùng SDK trên trang thanh toán và tuân thủ các yêu cầu về quyền riêng tư và sự đồng ý.'
  ],
  twice: ['Do not send one purchase to the same pixel or container through both Ad data and a custom pixel.','Meld dezelfde aankoop niet via zowel Advertentiegegevens als een aangepaste pixel bij dezelfde pixel of container.','N’envoyez pas un même achat au même pixel ou conteneur à la fois via Données publicitaires et un pixel personnalisé.','Không gửi cùng một giao dịch đến cùng pixel hoặc vùng chứa qua cả Dữ liệu quảng cáo và pixel tùy chỉnh.'],
  cancel: ['Saving replaces the current version. Click Cancel to avoid publishing changes.','Opslaan vervangt de huidige versie. Klik op Annuleren als je wijzigingen niet wilt publiceren.','L’enregistrement remplace la version actuelle. Cliquez sur Annuler pour ne pas publier vos modifications.','Khi lưu, phiên bản hiện tại sẽ bị thay thế. Chọn Hủy nếu không muốn xuất bản thay đổi.'],
  verify: ['BestCheckout has no testing extension. Verify results in Console, Network and the provider’s real-time event reports.','BestCheckout heeft geen testextensie. Controleer de console, het netwerkpaneel en de realtime gebeurtenisrapporten van de aanbieder.','BestCheckout ne fournit pas d’extension de test. Vérifiez la console, le panneau Réseau et les rapports d’événements en temps réel du prestataire.','BestCheckout không có tiện ích kiểm tra riêng. Hãy xem bảng điều khiển, bảng mạng và báo cáo sự kiện theo thời gian thực của nhà cung cấp.'],
  toc: ['On this page','Op deze pagina','Sur cette page','Trên trang này'],
  figTitle: ['Customer events','Klantgebeurtenissen','Événements clients','Sự kiện khách hàng'],
  figIntro: ['Subscribe to checkout and post-purchase events with JavaScript.','Abonneer je met JavaScript op gebeurtenissen tijdens en na het afrekenen.','Abonnez-vous aux événements de passage en caisse et d’après-achat avec JavaScript.','Dùng JavaScript để đăng ký nhận sự kiện khi thanh toán và sau khi mua hàng.'],
  figLearn: ['Learn more about pixels','Meer over pixels','En savoir plus sur les pixels','Tìm hiểu thêm về pixel'],
  figAdd: ['Add custom pixel','Aangepaste pixel toevoegen','Ajouter un pixel personnalisé','Thêm pixel tùy chỉnh'],
  figName: ['Name','Naam','Nom','Tên'],
  figStatus: ['Status','Status','Statut','Trạng thái'],
  figAction: ['Action','Actie','Action','Thao tác'],
  figAffiliate: ['Affiliate purchase tracking','Aankopen via partners','Suivi des achats affiliés','Theo dõi đơn hàng tiếp thị liên kết'],
  figFunnel: ['Checkout funnel analytics','Analyse van de afrekentrechter','Analyse du tunnel de paiement','Phân tích phễu thanh toán'],
  figOn: ['Enabled','Ingeschakeld','Activé','Đã bật'],
  figOff: ['Disabled','Uitgeschakeld','Désactivé','Đã tắt'],
  figEnable: ['Enable','Inschakelen','Activer','Bật'],
  figDisable: ['Disable','Uitschakelen','Désactiver','Tắt'],
  figAdvanced: ['This is an advanced feature that requires JavaScript knowledge.','Deze geavanceerde functie vereist kennis van JavaScript.','Cette fonctionnalité avancée nécessite des connaissances en JavaScript.','Đây là tính năng nâng cao, đòi hỏi kiến thức về JavaScript.'],
  figCode: ['Tracking code','Trackingcode','Code de suivi','Mã theo dõi'],
  figReference: ['View event reference','Gebeurtenissen bekijken','Consulter la référence des événements','Xem tài liệu sự kiện'],
  figAlert: ["This pixel isn't subscribed to any events. It won't track customer activity until you subscribe to an event.",'Deze pixel is nog niet op gebeurtenissen geabonneerd. Abonneer je op een gebeurtenis om klantactiviteit te volgen.','Ce pixel n’est abonné à aucun événement. Pour suivre l’activité des clients, abonnez-le à un événement.','Pixel này chưa đăng ký nhận sự kiện nào. Hãy đăng ký nhận sự kiện để theo dõi hoạt động của khách hàng.'],
  figStep1: [
    '// Step 1: Paste JavaScript only, without <script> tags.\n// Initialize your tracking tool or add standalone code here.',
    '// Stap 1: Plak alleen JavaScript, zonder <script>-tags.\n// Initialiseer hier je trackingtool of voeg zelfstandige code toe.',
    '// Étape 1 : collez uniquement du JavaScript, sans balises <script>.\n// Initialisez votre outil de suivi ou ajoutez du code autonome ici.',
    '// Bước 1: Chỉ dán JavaScript, không kèm thẻ <script>.\n// Khởi tạo công cụ theo dõi hoặc thêm mã độc lập tại đây.'
  ],
  figStep2: [
    '// Step 2 (optional): Uncomment the next 3 lines to log all standard events.',
    '// Stap 2 (optioneel): Verwijder de commentaartekens van de volgende 3 regels om alle standaardgebeurtenissen te loggen.',
    '// Étape 2 (facultatif) : décommentez les 3 lignes suivantes pour afficher tous les événements standard dans la console.',
    '// Bước 2 (tùy chọn): Bỏ dấu chú thích ở 3 dòng tiếp theo để ghi nhật ký mọi sự kiện tiêu chuẩn.'
  ],
  figFilter: [
    '// To track purchases only, replace all_standard_events with purchase.',
    '// Vervang all_standard_events door purchase om alleen aankopen te volgen.',
    '// Pour suivre uniquement les achats, remplacez all_standard_events par purchase.',
    '// Để chỉ theo dõi giao dịch mua, thay all_standard_events bằng purchase.'
  ],
  bulkTitle: ['Debugging: subscribe to all standard events','Testen: alle standaardgebeurtenissen volgen','Débogage : s’abonner à tous les événements standard','Gỡ lỗi: đăng ký nhận tất cả sự kiện tiêu chuẩn'],
  bulkIntro: [
    '{0} is a bulk subscription, not a ninth event. Either uncomment the subscription in the new pixel template or paste this example, not both. The console logs each event name as it occurs, not all eight at once.',
    'Met {0} volg je alle standaardgebeurtenissen. Het is geen negende gebeurtenis. Verwijder de commentaartekens in het sjabloon of plak dit voorbeeld, maar doe niet beide. De console toont elke naam zodra de gebeurtenis plaatsvindt, niet alle acht tegelijk.',
    '{0} est un abonnement groupé, pas un neuvième événement. Décommentez le code d’abonnement du modèle ou collez cet exemple, mais ne faites pas les deux. La console affiche chaque nom au déclenchement de l’événement, pas les huit à la fois.',
    '{0} là cách đăng ký hàng loạt, không phải sự kiện thứ 9. Bỏ dấu chú thích của đoạn đăng ký trong mẫu hoặc dán ví dụ này, không làm cả hai. Console ghi tên từng sự kiện khi xảy ra, không ghi cả 8 cùng lúc.'
  ],
  bulkNote: [
    'For example, look for {0} when checkout starts. This snippet sends nothing to third parties. After testing, subscribe only to the events you need to avoid duplicate reports from overlapping subscriptions.',
    'Bij het afrekenen zie je bijvoorbeeld {0}. Dit voorbeeld stuurt niets naar derden. Volg na de test alleen de benodigde gebeurtenissen om dubbele meldingen door overlappende abonnementen te voorkomen.',
    'Par exemple, recherchez {0} au début du passage en caisse. Cet exemple n’envoie rien à des tiers. Après le test, limitez les abonnements aux événements nécessaires afin d’éviter les envois en double.',
    'Ví dụ: tìm {0} khi bắt đầu thanh toán. Đoạn mã này không gửi dữ liệu cho bên thứ ba. Sau khi thử, chỉ đăng ký các sự kiện cần thiết để tránh gửi trùng khi các đăng ký chồng chéo.'
  ],
  figConnect: ['Connect pixel','Pixel verbinden','Connecter le pixel','Kết nối pixel'],
  figCancel: ['Cancel','Annuleren','Annuler','Hủy'],
  figSave: ['Save','Opslaan','Enregistrer','Lưu'],
  footer: ['BestCheckout Help Center. Illustrations show the Customer events list and Add custom pixel dialog.','BestCheckout Helpcentrum. De illustraties tonen de lijst Klantgebeurtenissen en het venster Aangepaste pixel toevoegen.','Centre d’aide BestCheckout. Les illustrations présentent la liste Événements clients et la fenêtre Ajouter un pixel personnalisé.','Trung tâm trợ giúp BestCheckout. Hình minh họa danh sách Sự kiện khách hàng và hộp thoại Thêm pixel tùy chỉnh.']
};
