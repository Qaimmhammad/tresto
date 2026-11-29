<?php

/*
|--------------------------------------------------------------------------
| Delivery-area catalog: Babylon Governorate (محافظة بابل), Iraq
|--------------------------------------------------------------------------
| Imported with `php artisan delivery-areas:import`. Re-running is safe: rows are matched by slug,
| reviewed rows are never changed, and branch delivery settings are never touched.
|
| Verification rule used for this file (research done 2026-11-29):
|   verified = the official COSIT table (2009) AND current OpenStreetMap agree on the name AND
|              the parent, and Arabic Wikipedia does not contradict them.
|   pending  = anything that exists only in newer sources, moved parent, or was renamed. These
|              stay hidden from restaurants and customers until a platform admin reviews them
|              (PATCH /api/platform-admin/delivery-areas/{id}).
|
| The 2022 administrative statistics in the Iraqi Investment Guide 2026 (investpromo.gov.iq) could
| not be retrieved (HTTP 403, no archived copy), so post-2009 changes are NOT officially verified.
|
| Sources:
|   cosit-2009: Iraqi Central Statistical Organization, Annual Abstract of Statistics, Table 1/5
|               "Administrative units and their area as in 2009",
|               https://www.cosit.gov.iq/AAS13/Physical%20Features%201/1.files/sheet006.htm
|               (read from the Wayback Machine snapshot of 2025-09-10; the live host was unreachable).
|   osm:        OpenStreetMap, © OpenStreetMap contributors, available under the Open Database
|               License (ODbL) https://www.openstreetmap.org/copyright. Boundary relations
|               (boundary=administrative, admin_level 4/6/7) and place=neighbourhood nodes, read via
|               the Overpass API on 2026-11-29.
|   wikipedia:  ar.wikipedia.org "محافظة بابل" (administrative divisions table), read 2026-11-29.
|
| Arabic names are stored with the Arabic letter ك (OSM uses the Persian ک in some names).
*/

$verified = 'cosit-2009 + osm';
$osmOnly = 'osm';

return [
    // ---------------------------------------------------------------- governorate
    [
        'slug' => 'iq-babylon',
        'parent' => null,
        'type' => 'governorate',
        'name_ar' => 'بابل',
        'name_en' => 'Babylon',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:3244378',
    ],

    // ---------------------------------------------------------------- Hilla district
    [
        'slug' => 'iq-babylon-hilla',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء الحلة',
        'name_en' => 'Al-Hillah District',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053197',
    ],
    [
        'slug' => 'iq-babylon-hilla-centre',
        'parent' => 'iq-babylon-hilla',
        'type' => 'subdistrict',
        'name_ar' => 'مركز قضاء الحلة',
        'name_en' => 'Al-Hillah Central Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053199',
    ],
    [
        'slug' => 'iq-babylon-abu-gharaq',
        'parent' => 'iq-babylon-hilla',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية أبي غرق',
        'name_en' => 'Abu Gharaq Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053198',
    ],

    // ---------------------------------------------------------------- Al-Mahawil district
    [
        'slug' => 'iq-babylon-mahawil',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء المحاويل',
        'name_en' => 'Al-Mahawil District',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053200',
    ],
    [
        'slug' => 'iq-babylon-mahawil-centre',
        'parent' => 'iq-babylon-mahawil',
        'type' => 'subdistrict',
        'name_ar' => 'مركز قضاء المحاويل',
        'name_en' => 'Al-Mahawil Central Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053201',
    ],
    [
        'slug' => 'iq-babylon-imam',
        'parent' => 'iq-babylon-mahawil',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية الإمام',
        'name_en' => 'Al-Imam Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053202',
    ],
    [
        'slug' => 'iq-babylon-nil',
        'parent' => 'iq-babylon-mahawil',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية النيل',
        'name_en' => 'Al-Nil Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053203',
    ],

    // ---------------------------------------------------------------- Al-Hashimiyah district
    [
        'slug' => 'iq-babylon-hashimiyah',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء الهاشمية',
        'name_en' => 'Al-Hashimiyah District',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053207',
    ],
    [
        'slug' => 'iq-babylon-hashimiyah-centre',
        'parent' => 'iq-babylon-hashimiyah',
        'type' => 'subdistrict',
        'name_ar' => 'مركز قضاء الهاشمية',
        'name_en' => 'Al-Hashimiyah Central Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053210',
    ],
    [
        'slug' => 'iq-babylon-qasim',
        'parent' => 'iq-babylon-hashimiyah',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية القاسم',
        'name_en' => 'Al-Qasim Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053208',
    ],
    [
        'slug' => 'iq-babylon-tulayah',
        'parent' => 'iq-babylon-hashimiyah',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية الطليعة',
        'name_en' => 'Al-Tulayah Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053209',
    ],

    // ---------------------------------------------------------------- Al-Musayyib district
    [
        'slug' => 'iq-babylon-musayyib',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء المسيب',
        'name_en' => 'Al-Musayyib District',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053193',
    ],
    [
        'slug' => 'iq-babylon-musayyib-centre',
        'parent' => 'iq-babylon-musayyib',
        'type' => 'subdistrict',
        'name_ar' => 'مركز قضاء المسيب',
        'name_en' => 'Al-Musayyib Central Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053191',
    ],
    [
        'slug' => 'iq-babylon-saddat-al-hindiyah',
        'parent' => 'iq-babylon-musayyib',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية سدة الهندية',
        'name_en' => 'Saddat Al-Hindiyah Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053192',
    ],
    [
        'slug' => 'iq-babylon-iskandariya',
        'parent' => 'iq-babylon-musayyib',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية الإسكندرية',
        'name_en' => 'Al-Iskandariya Subdistrict',
        'verification_status' => 'verified',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053189',
    ],
    [
        'slug' => 'iq-babylon-jurf-al-sakhar',
        'parent' => 'iq-babylon-musayyib',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية جرف الصخر',
        'name_en' => 'Jurf Al Sakhar Subdistrict',
        'verification_status' => 'pending',
        'source' => $verified,
        'source_reference' => 'osm:relation:11053190',
        'review_notes' => 'COSIT 2009 and OSM agree, but Arabic Wikipedia lists it as "ناحية جرف النصر" (renamed). Confirm the current official name.',
    ],

    // ---------------------------------------------------------------- Post-2009 changes (pending)
    [
        'slug' => 'iq-babylon-kutha',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء كوثى',
        'name_en' => 'Kutha District',
        'verification_status' => 'pending',
        'source' => $osmOnly,
        'source_reference' => 'osm:relation:11053194',
        'review_notes' => 'Not in COSIT 2009. OSM and Arabic Wikipedia list it as a district. Confirm with current official data.',
    ],
    [
        'slug' => 'iq-babylon-jablah',
        'parent' => 'iq-babylon-kutha',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية جبلة',
        'name_en' => 'Jablah Subdistrict',
        'verification_status' => 'pending',
        'source' => $osmOnly,
        'source_reference' => 'osm:relation:11053196',
        'review_notes' => 'Not in COSIT 2009. OSM: under Kutha District. Wikipedia writes "ناحية جبلة (المشروع)".',
    ],
    [
        'slug' => 'iq-babylon-mashru',
        'parent' => 'iq-babylon-kutha',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية المشروع',
        'name_en' => "Al-Mashru' Subdistrict",
        'verification_status' => 'pending',
        'source' => 'cosit-2009 + osm (conflicting parent)',
        'source_reference' => 'osm:relation:11053195',
        'review_notes' => 'Parent conflict: COSIT 2009 puts it under Al-Mahawil District, OSM under Kutha District. Wikipedia may treat it as the same unit as Jablah.',
    ],
    [
        'slug' => 'iq-babylon-western-hamzah',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء الحمزة الغربي',
        'name_en' => 'Western Al-Hamzah District',
        'verification_status' => 'pending',
        'source' => $osmOnly,
        'source_reference' => 'osm:relation:11053204',
        'review_notes' => 'Not in COSIT 2009. OSM and Arabic Wikipedia list it as a district. Confirm with current official data.',
    ],
    [
        'slug' => 'iq-babylon-madhatiyah',
        'parent' => 'iq-babylon-western-hamzah',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية المدحتية',
        'name_en' => 'Al-Madhatiyah Subdistrict',
        'verification_status' => 'pending',
        'source' => 'cosit-2009 + osm (conflicting parent)',
        'source_reference' => 'osm:relation:11053205',
        'review_notes' => 'Parent conflict: COSIT 2009 puts it under Al-Hashimiyah District, OSM and Wikipedia under Western Al-Hamzah District.',
    ],
    [
        'slug' => 'iq-babylon-shawmali',
        'parent' => 'iq-babylon-western-hamzah',
        'type' => 'subdistrict',
        'name_ar' => 'ناحية الشوملي',
        'name_en' => 'Al-Shawmali Subdistrict',
        'verification_status' => 'pending',
        'source' => 'cosit-2009 + osm (conflicting parent)',
        'source_reference' => 'osm:relation:11053211',
        'review_notes' => 'Parent conflict: COSIT 2009 puts it under Al-Hashimiyah District, OSM and Wikipedia under Western Al-Hamzah District.',
    ],
    [
        'slug' => 'iq-babylon-kifl',
        'parent' => 'iq-babylon',
        'type' => 'district',
        'name_ar' => 'قضاء الكفل',
        'name_en' => 'Al-Kifl District',
        'verification_status' => 'pending',
        'source' => 'cosit-2009 + osm (conflicting level)',
        'source_reference' => 'osm:relation:11053206',
        'review_notes' => 'Level conflict: COSIT 2009 lists "ناحية الكفل" under Al-Hillah District. OSM has it at district level with the Arabic name "قضاء الكفل" but the English name "Al-Kifl Subdistrict". Wikipedia lists a district with its own subdistricts. Confirm the level and parent.',
    ],

    // ---------------------------------------------------------------- Hilla neighbourhood candidates (pending)
    // place=neighbourhood nodes inside the OSM boundary of Al-Hillah Central Subdistrict. OSM coverage
    // of Hilla neighbourhoods is very incomplete; these are review candidates, not a full list.
    ...array_map(fn (array $row) => [
        'slug' => 'iq-babylon-hilla-centre-osm-n'.$row[0],
        'parent' => 'iq-babylon-hilla-centre',
        'type' => 'neighborhood',
        'name_ar' => $row[1],
        'name_en' => $row[2],
        'verification_status' => 'pending',
        'source' => $osmOnly,
        'source_reference' => 'osm:node:'.$row[0],
        'review_notes' => $row[3] ?? 'OSM neighbourhood candidate; parent derived from the OSM boundary. Verify the name and spelling.',
    ], [
        ['5418881621', 'حي الاسكان', 'Al Eskan District'],
        ['7202253085', 'حي الامين', null],
        ['2487988926', 'حي البكرلي', 'Hayy Al-Bakarly'],
        ['12018224345', 'حي الطيارة', null, 'OSM neighbourhood candidate (a second node with the same name exists: osm:node:13958498165). Verify the name and extent.'],
        ['2487988862', 'حي العسكري', null],
        ['2487988928', 'حي الكرامة (2)', 'ALKARAMA'],
        ['13958498016', 'حي الكفاءات', null],
        ['5504609225', 'حي المعلمين', null],
        ['2487988921', 'حي نادر', 'Hayy Nadir'],
        ['13958497544', 'وردية خارج', null, 'OSM neighbourhood candidate (also a village node "ورديه خارج", osm:node:6255693633). Verify the spelling and whether it is a neighbourhood.'],
    ]),
];
