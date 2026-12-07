// Canonical storefront product and category definitions.
export const P=[
["isim-kolye-klasik","Kişiye Özel İsim Kolye","İsimli Kolyeler",749,"ÇOK SEVİLEN","/assets/images/product-name-necklace.svg",["Altın","Gümüş","Rose"],["40 cm","45 cm","50 cm"]],
["goz-bileklik","Göz Baskılı Bileklik","Göz Bileklikleri",899,"KİŞİYE ÖZEL","/assets/images/product-eye-bracelet.svg",["Gümüş","Siyah"],["19-20 cm","21-22 cm","23-24 cm"]],
["fotografli-yuvarlak-kolye","Fotoğraflı Yuvarlak Kolye","Fotoğraflı Kolyeler",849,"HEDİYELİK","/assets/images/product-photo-pendant.svg",["Altın","Gümüş","Rose"],["40 cm","45 cm","50 cm"]],
["harfli-celik-bileklik","Harfli Çelik Bileklik","Çelik Takılar",599,"YENİ","/assets/images/product-eye-bracelet.svg",["Gümüş","Siyah"],["19-20 cm","21-22 cm","23-24 cm"]],
["sonsuzluk-isim-kolye","Sonsuzluk İsim Kolye","İsimli Kolyeler",799,"İKİ İSİM","/assets/images/product-name-necklace.svg",["Altın","Gümüş","Rose"],["40 cm","45 cm","50 cm"]],
["kalp-fotograf-kolye","Kalp Fotoğraflı Kolye","Fotoğraflı Kolyeler",899,"HEDİYELİK","/assets/images/product-photo-pendant.svg",["Altın","Gümüş","Rose"],["40 cm","45 cm","50 cm"]],
["cocuk-isim-bileklik","Çocuk İsim Bilekliği","İsimli Bileklikler",649,"ÇOCUK","/assets/images/product-name-necklace.svg",["Altın","Gümüş"],["12-14 cm","14-16 cm","16-18 cm"]],
["yonca-harf-kolye","Dört Harfli Yonca Kolye","Çelik Takılar",699,"YENİ","/assets/images/product-name-necklace.svg",["Altın","Gümüş"],["40 cm","45 cm","50 cm"]],
["tarih-koordinat-bileklik","Tarih ve Koordinat Bileklik","Çelik Takılar",699,"ANLAMLI","/assets/images/product-eye-bracelet.svg",["Gümüş","Siyah"],["19-20 cm","21-22 cm","23-24 cm"]],
["harfli-kol-dugmesi","Kişiye Özel Kol Düğmesi","Erkek Aksesuar",799,"ERKEK","/assets/images/product-eye-bracelet.svg",["Gümüş","Siyah"],[]],
["isimli-tesbih","İsimli ve Harfli Tesbih","Erkek Aksesuar",949,"ÖZEL HEDİYE","/assets/images/product-tesbih.svg",["Oniks (Siyah)","Kaplan Gözü","Hematit","Akuamarin","Kehribar"],["10 mm","12 mm"]],
["plaka-kunye","Kişiye Özel Çelik Künye","Çelik Takılar",749,"ZAMANSIZ","/assets/images/product-eye-bracelet.svg",["Gümüş","Siyah"],["19-20 cm","21-22 cm","23-24 cm"]]
];
export const CATS=[["","Tüm ürünler"],["isimli-kolye","İsimli kolyeler"],["goz-bileklik","Göz bileklikleri"],["fotografli-kolye","Fotoğraflı kolyeler"],["isimli-bileklik","İsimli bileklikler"],["celik-taki","Çelik takılar"],["erkek-aksesuar","Erkek aksesuar"]];
const group=p=>p[2]==="İsimli Kolyeler"||p[2]==="Fotoğraflı Kolyeler"?"kolye":p[2].includes("Bileklik")||p[2]==="Çelik Takılar"?"bileklik":"erkek";
