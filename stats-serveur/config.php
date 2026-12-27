<?php
/**
 * Statistiques des Randothèques : réglages.
 * Le mot de passe n'est pas ici (dépôt public) : il est dans secret.php, écrit au
 * déploiement à partir du secret GitHub STATS_ADMIN_PASSWORD.
 */
return array(
	'timezone'        => 'Europe/Paris',

	// Domaine des deux sites (même sous-domaine o2switch, un dossier chacun).
	'site_host'       => 'randotheque.anthony-bondon.fr',

	// Sites suivis : clé envoyée par le script de suivi => nom et dossier sur le sous-domaine.
	'sites'           => array(
		'ga' => array(
			'name' => 'Les Godillots Ailés',
			'path' => '/godillots-ailes/',
			// Blog du club, où le compteur est intégré : les clics sur ses audios (mp3) sont suivis par
			// assets/blog-suivi.js et affichés dans l'onglet « Blog Godillots » de l'espace stats.
			'blog' => array(
				'name'    => 'Blog Godillots',
				'url'     => 'https://godillotsailes.blogspot.com',
				// Adresses d'où ces clics sont acceptés (le blog, tel que le navigateur l'annonce).
				'origins' => array( 'https://godillotsailes.blogspot.com' ),
			),
		),
		'gm' => array(
			'name' => 'Gérard & Martine',
			'path' => '/gerard-martine/',
		),
	),

	// Autres adresses autorisées à envoyer des visites (le sous-domaine lui-même l'est toujours).
	'allowed_origins' => array(
		'https://randotheque.anthony-bondon.fr',
	),

	// Pays d'où les visites sont comptées (codes ISO). Les autres sont considérées comme du faux
	// trafic (robots, fermes de clics) et écartées. Une visite dont le pays est inconnu est gardée.
	// Europe, Amérique du Nord, Maghreb, outre-mer français, Australie / Nouvelle-Zélande.
	'allowed_countries' => array(
		'FR', 'BE', 'CH', 'LU', 'MC', 'AD', 'ES', 'IT', 'PT', 'DE', 'AT', 'NL', 'GB', 'IE', 'DK', 'SE', 'NO', 'FI', 'IS',
		'PL', 'CZ', 'SK', 'HU', 'SI', 'HR', 'GR', 'MT', 'CY', 'EE', 'LV', 'LT', 'RO', 'BG', 'LI', 'SM', 'VA',
		'US', 'CA',
		'MA', 'TN', 'DZ',
		'RE', 'GP', 'MQ', 'GF', 'YT', 'NC', 'PF', 'PM', 'BL', 'MF', 'WF',
		'AU', 'NZ',
	),

	// Hébergeurs et centres de données : un vrai randonneur ne navigue pas depuis un serveur.
	// Reconnus par le nom de l'opérateur réseau (base DB-IP ASN Lite). Pas Cloudflare, Akamai
	// ni Fastly : ils transportent aussi les vrais visiteurs (Relais privé iCloud, WARP).
	'datacenter_pattern' => '~amazon|aws|google cloud|google llc|microsoft|azure|ovh|hetzner|digitalocean|linode|akamai connected cloud|vultr|choopa|constant company|scaleway|online s\.a\.s|contabo|oracle|alibaba|tencent|huawei cloud|m247|leaseweb|ionos|1&1|hostinger|hostwinds|colocrossing|datacamp|cdn77|g-core|gcore|packet|equinix|servers\.com|psychz|quadranet|kamatera|upcloud|netcup|ionos|o2switch|ikoula|hivelocity|zenlayer|tzulo|clouvider|worldstream|nforce|serverion|limestone|buyvm|frantech|racknerd|cogent|hurricane electric|selectel|timeweb|yandex|baidu|bytedance|hosting|datacenter|data center|server~i',

	// En-tête qui porte l'IP réelle quand le serveur est derrière un proxy (ex. 'HTTP_CF_CONNECTING_IP'
	// si le sous-domaine passe un jour en nuage orange chez Cloudflare). Vide : connexion directe.
	'proxy_header'    => '',

	// Mot de passe des espaces stats (le même pour les deux sites) : seulement son empreinte bcrypt,
	// le mot de passe lui-même n'est écrit nulle part. Pour le changer :
	//   php -r 'echo password_hash("nouveau-mot-de-passe", PASSWORD_BCRYPT, ["cost" => 12]);'
	// et coller le résultat ici. 8 essais ratés bloquent l'adresse pendant un quart d'heure.
	'password_hash'   => '$2y$12$d2zWdsF2yEQj.4IfJe1Ef.bu4vTyu73qb8z6NY5ubt4gluG3mlQrm',

	// Durée sans activité après laquelle une visite est terminée (minutes).
	'session_minutes' => 30,

	// Conservation des données, en mois (CNIL : 25 au maximum).
	'retention'       => 25,
);
