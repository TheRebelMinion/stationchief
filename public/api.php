<?php
/* Station Chief accounts. Everyone's agents, henchmen and missions are private to them. A mission can be shared by invite code:
   its Admin then sees the agents players bring to it, and players see only what brief() below puts together. Nothing else ever leaves an account. */
declare(strict_types=1);
const HOME = 'https://w4creations.com/stationchief/', MAILFROM = 'stationchief@w4creations.com';
const MAX_BODY = 3000000, MAX_DOC = 1500000, MAX_ALL = 60000000, MAX_DOCS = 3000, STAY = 60 * 86400;
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store, private'); header('X-Content-Type-Options: nosniff');

class Stop extends Exception { public $more = []; }
function stop(string $say, int $code = 400) { throw new Stop($say, $code); }
function out($x, int $code = 200) { http_response_code($code); echo json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION); exit; }
function enc($x): string { return json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR); }
function dec(string $s) { return json_decode($s, false, 64, JSON_THROW_ON_ERROR); }

$local = in_array($_SERVER['SERVER_NAME'] ?? '', ['127.0.0.1', 'localhost'], true) && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true) && PHP_SAPI === 'cli-server';
$web = dirname(__DIR__); $box = dirname($web) . '/stationchief-data'; $liveDir = $web . '/stationchief-live';

/* ---- the database: one file, kept outside the public folder ---- */
function db(): PDO {
  static $db = null; if ($db) return $db; global $box;
  if (!is_dir($box) && !@mkdir($box, 0700, true)) stop('Accounts are not set up on this server yet.', 503);
  $db = new PDO('sqlite:' . $box . '/accounts.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_OBJ]);
  $db->exec('PRAGMA busy_timeout=8000; PRAGMA journal_mode=TRUNCATE; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 1) $db->exec("BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pass TEXT NOT NULL, live TEXT NOT NULL, made INTEGER NOT NULL, last INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, why TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS shut(ip TEXT PRIMARY KEY, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS resets(hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS tries(what TEXT NOT NULL, t INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS tries_i ON tries(what, t);
    CREATE TABLE IF NOT EXISTS docs(owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, seen TEXT, gm INTEGER, mid TEXT, rev INTEGER NOT NULL, PRIMARY KEY(owner, id)); CREATE INDEX IF NOT EXISTS docs_gm ON docs(gm, mid);
    CREATE TABLE IF NOT EXISTS codes(gm INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, mid TEXT NOT NULL, code TEXT NOT NULL UNIQUE, PRIMARY KEY(gm, mid));
    CREATE TABLE IF NOT EXISTS members(gm INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, mid TEXT NOT NULL, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(gm, mid, user)); CREATE INDEX IF NOT EXISTS members_u ON members(user);
    CREATE TABLE IF NOT EXISTS news(gm INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, mid TEXT NOT NULL, text TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER NOT NULL); INSERT OR IGNORE INTO meta VALUES('rev', 1);
    PRAGMA user_version=1; COMMIT;");
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 2) $db->exec("BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, type TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL, size INTEGER NOT NULL, made INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS images_o ON images(owner); PRAGMA user_version=2; COMMIT;");
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 3) $db->exec("BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS stats(day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day, k)); CREATE TABLE IF NOT EXISTS visitors(day TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY(day, v)); CREATE TABLE IF NOT EXISTS salt(day TEXT PRIMARY KEY, v TEXT NOT NULL); PRAGMA user_version=3; COMMIT;");
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 4) $db->exec("BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS bugs(id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, user INTEGER, text TEXT NOT NULL, mail TEXT NOT NULL, page TEXT NOT NULL, rules TEXT NOT NULL, version TEXT NOT NULL, source TEXT NOT NULL, browser TEXT NOT NULL, errors TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0); PRAGMA user_version=4; COMMIT;");
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 5) $db->exec("BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT UNIQUE, kind TEXT NOT NULL, day TEXT NOT NULL, version TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, stamp INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0); ALTER TABLE users ADD COLUMN news INTEGER NOT NULL DEFAULT 0; PRAGMA user_version=5; COMMIT;");
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 6) $db->exec("BEGIN IMMEDIATE; ALTER TABLE bugs ADD COLUMN sort TEXT NOT NULL DEFAULT 'bug'; PRAGMA user_version=6; COMMIT;");
  return $db;
}
/* What's new. Entries that ship with a release (updates.js) are copied in once; after that they are the owner's to edit or remove. */
function posts($u): array {
  $f = __DIR__ . '/updates.js'; $src = is_file($f) ? (string) file_get_contents($f) : ''; $sum = crc32($src);
  if ($src !== '' && (int) q("SELECT COALESCE((SELECT v FROM meta WHERE k='updates'), -1)")->fetchColumn() !== $sum) {
    $at = strpos($src, '['); $l = json_decode(substr($src, $at, strrpos($src, ']') - $at + 1)); if (is_array($l)) foreach (array_reverse($l) as $x) q('INSERT OR IGNORE INTO posts(key, kind, day, version, title, body, stamp) VALUES(?,?,?,?,?,?,?)', $x->key, 'update', $x->date, $x->version, $x->title, '- ' . implode("\n- ", $x->items), !empty($x->quiet) ? 0 : 1 + (int) q('SELECT COALESCE(MAX(stamp), 0) FROM posts')->fetchColumn());
    q("INSERT INTO meta VALUES('updates', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", $sum);
  }
  return ['list' => q('SELECT id, kind, day AS date, version, title, body, stamp FROM posts WHERE hidden=0 ORDER BY day DESC, id DESC LIMIT 200')->fetchAll()] + ($u ? ['seen' => (int) $u->news] : []);
}
function q(string $sql, ...$v): PDOStatement { $s = db()->prepare($sql); $s->execute($v); return $s; }
function one(string $sql, ...$v) { return q($sql, ...$v)->fetch() ?: null; }
function rev(): int { q("UPDATE meta SET v=v+1 WHERE k='rev'"); return (int) q("SELECT v FROM meta WHERE k='rev'")->fetchColumn(); }
function nowRev(): int { return (int) q("SELECT v FROM meta WHERE k='rev'")->fetchColumn(); }
/* one spare copy a day, kept for a week */
function spare(): void {
  global $box; $f = $box . '/spare-' . gmdate('Y-m-d') . '.sqlite'; if (is_file($f)) return; $h = @fopen($box . '/spare.lock', 'c'); if (!$h || !flock($h, LOCK_EX | LOCK_NB)) return;
  try { if (!is_file($f)) db()->exec('VACUUM INTO ' . db()->quote($f)); $l = glob($box . '/spare-*.sqlite'); sort($l); foreach (array_slice($l, 0, -7) as $o) unlink($o); sweep(); } catch (Throwable $e) { error_log('stationchief spare: ' . $e->getMessage()); }
}

/* ---- telling open pages that something changed: a tiny file each page can check without waking the server ---- */
$told = [];
function tell(...$ids): void { global $told; foreach ($ids as $i) if ($i) $told[(int) $i] = 1; }
function spread(): void {
  global $told, $liveDir; if (!$told) return; if (!is_dir($liveDir)) { @mkdir($liveDir, 0755); @file_put_contents($liveDir . '/index.html', ''); @file_put_contents($liveDir . '/.htaccess', "Options -Indexes\n<IfModule mod_headers.c>\nHeader set Cache-Control \"no-store\"\n</IfModule>\n"); }
  $r = (string) nowRev(); foreach (array_keys($told) as $i) { $l = one('SELECT live FROM users WHERE id=?', $i); if ($l) @file_put_contents("$liveDir/{$l->live}.txt", $r, LOCK_EX); }
}
function membersOf(int $gm, string $mid): array { return q('SELECT user FROM members WHERE gm=? AND mid=?', $gm, $mid)->fetchAll(PDO::FETCH_COLUMN); }

/* ---- signing in ---- */
function ip(): string { return (string) ($_SERVER['REMOTE_ADDR'] ?? ''); }
function slow(string $what, int $most, int $secs): void { $n = (int) q('SELECT COUNT(*) FROM tries WHERE what=? AND t>?', $what, time() - $secs)->fetchColumn(); if ($n >= $most) stop('Too many tries. Wait a while, then try again.', 429); }
function tried(string ...$what): void { foreach ($what as $w) q('INSERT INTO tries VALUES(?,?)', $w, time()); if (random_int(1, 50) === 1) q('DELETE FROM tries WHERE t<?', time() - 86400); }
function cookie(string $v, int $until): void { global $local; setcookie('stationchief', $v, ['expires' => $until, 'path' => '/', 'secure' => !$local, 'httponly' => true, 'samesite' => 'Lax']); }
function enter(int $user): void { $t = bin2hex(random_bytes(32)); q('INSERT INTO sessions VALUES(?,?,?)', hash('sha256', $t), $user, time() + STAY); q('DELETE FROM sessions WHERE until<?', time()); cookie($t, time() + STAY); }
function me(bool $need = true) {
  static $u = false; if ($u !== false) { if (!$u && $need) stop('Please sign in.', 401); return $u; }
  $t = $_COOKIE['stationchief'] ?? ''; $u = is_string($t) && preg_match('/^[0-9a-f]{64}$/', $t) ? one('SELECT u.*, s.until FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.until>?', hash('sha256', $t), time()) : null;
  if ($u && $u->until < time() + STAY - 7 * 86400) { q('UPDATE sessions SET until=? WHERE hash=?', time() + STAY, hash('sha256', $t)); cookie($t, time() + STAY); }
  if ($u && $u->banned) $u = null; if ($u && $u->last < time() - 3600) q('UPDATE users SET last=?, ip=? WHERE id=?', time(), ip(), $u->id);
  if (!$u && $need) stop('Please sign in.', 401); return $u;
}
function text($v, int $max): string { return is_string($v) ? mb_substr(trim(preg_replace('/[\x00-\x1f\x7f]+/u', ' ', $v) ?? ''), 0, $max) : ''; }
function email($v): string { $e = strtolower(text($v, 200)); if (!filter_var($e, FILTER_VALIDATE_EMAIL)) stop('Enter a full email address.'); return $e; }
function person($v): string { $n = text(is_string($v) ? str_replace(['<', '>', '"'], '', $v) : '', 40); if ($n === '') stop('Enter the name other players should see.'); return $n; }
function secret($v): string { if (!is_string($v) || mb_strlen($v) < 8) stop('Use a password of at least 8 characters.'); if (strlen($v) > 200) stop('That password is too long.'); return $v; }
function card($u): array { return ['id' => (int) $u->id, 'name' => $u->name, 'email' => $u->email, 'live' => $u->live, 'owner' => owns($u)] + (owns($u) ? ['bugs' => (int) q('SELECT COUNT(*) FROM bugs WHERE done=0')->fetchColumn()] : []); }

/* ---- keeping attackers out ---- */
const BANNED = 'This account is suspended because it sent code meant to attack the site. If that is a mistake, contact the site owner.';
function owns($u): bool { return (int) $u->id === 1; }      // the first account made runs the site; its number is never given out again
/* Text that only makes sense as an attack: a script or frame tag, a tag that runs something, or a link that is a script. Plain < and > are fine. */
function hostile($v): ?string {
  if (is_string($v)) return preg_match('~<\s*/?\s*(script|iframe)\b[^>]*>|<[a-z!/][^>]{0,2000}[\s/"\']on[a-z]{3,24}\s*=|^\s*(javascript|vbscript)\s*:|\b(href|src|action)\s*=\s*["\']?\s*(javascript|vbscript)\s*:~i', $v) === 1 ? mb_substr($v, 0, 160) : null;
  if (is_array($v) || is_object($v)) foreach ($v as $k => $z) { $h = (is_string($k) ? hostile($k) : null) ?? hostile($z); if ($h !== null) return $h; } return null;
}
function away(int $p, string $say): void {                // off every mission someone else runs; their own things stay theirs
  foreach (q('SELECT m.gm, m.mid, u.name FROM members m JOIN users u ON u.id=m.user WHERE m.user=?', $p)->fetchAll() as $m) { tell($m->gm, ...membersOf((int) $m->gm, $m->mid)); q('INSERT INTO news VALUES(?,?,?)', $m->gm, $m->mid, $m->name . $say); }
  q('DELETE FROM members WHERE user=?', $p); q('UPDATE docs SET gm=NULL, mid=NULL, seen=NULL WHERE owner=?', $p); rev();
}
function ban($u, string $why): void { q('UPDATE users SET banned=?, why=? WHERE id=?', time(), $why, $u->id); q('DELETE FROM sessions WHERE user=?', $u->id); q('DELETE FROM resets WHERE user=?', $u->id); q('DELETE FROM codes WHERE gm=?', $u->id); away((int) $u->id, ' was removed as a player: the account was suspended.'); foreach (q('SELECT DISTINCT user FROM members WHERE gm=?', $u->id)->fetchAll(PDO::FETCH_COLUMN) as $p) tell($p); q('DELETE FROM members WHERE gm=?', $u->id); q('UPDATE docs SET gm=NULL, mid=NULL, seen=NULL WHERE gm=?', $u->id); }
function guard($u, $in): void {
  $h = hostile($in); if ($h === null) return; if (owns($u)) stop('That text looks like attack code, so it was not saved.', 400);
  ban($u, 'Sent: ' . $h); q('INSERT OR REPLACE INTO shut VALUES(?,?)', ip(), time() + 7 * 86400); cookie('', 1); $e = new Stop(BANNED, 403); $e->more = ['banned' => true]; throw $e;
}
function today(?int $t = null): string { return (new DateTimeImmutable('@' . ($t ?? time())))->setTimezone(new DateTimeZone('America/Los_Angeles'))->format('Y-m-d'); }
function boss() { $u = me(); if (!owns($u)) stop('Not found.', 404); return $u; }

/* ---- records ---- */
function isId($s): bool { return is_string($s) && preg_match('/^[\w-]{1,64}$/', $s) === 1; }
/* Someone else's record is known as x<owner>_<id>, so two people may use the same id. */
function split(string $id): array { return preg_match('/^x(\d{1,12})_([\w-]{1,64})$/', $id, $m) ? [(int) $m[1], $m[2]] : [0, $id]; }
function kindOf($d): string {
  if (!is_object($d) || !isId($d->id ?? null)) stop('That record is damaged.');
  if (($d->kind ?? '') === 'log') { if (!is_array($d->items ?? null) || !is_string($d->mission ?? null)) stop('That record is damaged.'); return 'log'; }
  if (($d->kind ?? '') === 'mission') { if (!is_string($d->name ?? null)) stop('That record is damaged.'); return 'mission'; }
  if (is_array($d->men ?? null)) return 'squad'; if (is_object($d->rolls ?? null)) return 'agent'; stop('That record is damaged.');
}
/* Which shared mission an agent is on: its owner must be a player there. */
function sharedOn(int $owner, $d, string $kind): array {
  if ($kind !== 'agent') return [null, null]; [$gm, $mid] = split(is_string($d->mission ?? null) ? $d->mission : ''); if (!$gm || $gm === $owner) return [null, null];
  return one('SELECT 1 FROM members WHERE gm=? AND mid=? AND user=?', $gm, $mid, $owner) ? [$gm, $mid] : [null, null];
}
/* The Admin's own missions have plain ids; to a player they are x<admin>_<id>. Agents name their mission in several places, always as a whole value. */
function forAdmin(string $json, int $gm, string $mid): string { return str_replace('"x' . $gm . '_' . $mid . '"', '"' . $mid . '"', $json); }
function forPlayer(string $json, int $gm): string { foreach (q("SELECT id FROM docs WHERE owner=? AND kind='mission'", $gm)->fetchAll(PDO::FETCH_COLUMN) as $m) $json = str_replace('"' . $m . '"', '"x' . $gm . '_' . $m . '"', $json); return $json; }

/* A change arrives as small steps, so two people can work on one agent without undoing each other. A place in a list is [number, name]. */
function mark($z) { if (!is_object($z)) return null; foreach (['id', 'name', 'k', 'key', 'what'] as $f) if (isset($z->$f) && is_string($z->$f)) return $z->$f; return null; }
function apply($doc, array $steps) {
  foreach ($steps as $s) {
    if (!is_object($s) || !is_array($s->p ?? null) || !$s->p || count($s->p) > 30) stop('That change could not be read.');
    $at = $doc; $path = $s->p; $last = array_pop($path); $ok = true; $hold = null;
    foreach ($path as $k) { [$at, $ok] = step($at, $k); if (!$ok) break; }
    if (!$ok) continue;
    if (is_array($last)) { if (!is_object($at) || !($at instanceof Slot)) continue; $i = place($at->get(), $last); if ($i === null) continue; $l = $at->get(); $l[$i] = $s->v ?? null; $at->set($l); continue; }
    if ($at instanceof Slot) $at = $at->get(); if (!is_object($at) || !is_string($last) && !is_int($last) || $last === '' || ((string) $last)[0] === "\0") continue; $last = (string) $last;
    if (property_exists($s, 'a')) { if (is_array($s->a)) $at->$last = array_merge(is_array($at->$last ?? null) ? $at->$last : [], $s->a); }
    elseif (property_exists($s, 'x')) unset($at->$last); else $at->$last = $s->v ?? null;
  } return $doc;
}
/* PHP lists are copied when read, so a list is reached through the record that holds it. */
class Slot { public $o; public $k; public $up; function __construct($o, $k, $up = null) { $this->o = $o; $this->k = $k; $this->up = $up; } function get() { return $this->up ? $this->up->get()[$this->k] : $this->o->{$this->k}; } function set($v) { if ($this->up) { $l = $this->up->get(); $l[$this->k] = $v; $this->up->set($l); } else $this->o->{$this->k} = $v; } }
function place($l, $k): ?int { if (!is_array($l) || !is_array($k) || !is_int($k[0] ?? null)) return null; $m = $k[1] ?? null; if (isset($l[$k[0]]) && ($m === null || mark($l[$k[0]]) === $m)) return $k[0]; if ($m !== null) foreach ($l as $i => $z) if (mark($z) === $m) return $i; return null; }
function step($at, $k): array {
  if (is_array($k)) { if (!($at instanceof Slot)) return [null, false]; $i = place($at->get(), $k); if ($i === null) return [null, false]; $z = $at->get()[$i]; return is_object($z) ? [$z, true] : (is_array($z) ? [new Slot(null, $i, $at), true] : [null, false]); }
  if ($at instanceof Slot) return [null, false]; $k = (string) $k; if (!is_object($at) || $k === '' || $k[0] === "\0" || !property_exists($at, $k)) return [null, false]; $z = $at->$k; return is_object($z) ? [$z, true] : (is_array($z) ? [new Slot($at, $k), true] : [null, false]);
}

/* ---- pictures: maps and handouts, kept outside the public folder and sent only to people who may see them ---- */
const MAX_IMG = 3500000, MAX_IMGS = 150000000, IMG_COUNT = 400;
function imgFile(string $id): string { global $box; return "$box/images/$id"; }
function dropImage(string $id): void { q('DELETE FROM images WHERE id=?', $id); foreach (glob(imgFile($id) . '*') ?: [] as $f) @unlink($f); }
function mapsOf($x): array { return array_values(array_filter(is_array($x->maps ?? null) ? $x->maps : [], fn($m) => is_object($m) && is_string($m->id ?? null) && is_string($m->img ?? null) && preg_match('/^[0-9a-f]{32}$/', $m->img))); }
/* The covers, in the order they were made: each hides a part, or (u) shows it again. A part is a box (x, y, w, h) or an outline (p), in shares of the picture.
   Null when they make no sense; then the picture is not shown at all. */
function coversOf($m): ?array {
  if (!property_exists($m, 'covers') || $m->covers === null) return []; if (!is_array($m->covers) || count($m->covers) > 2000) return null; $out = []; $all = 0; $n = fn($v) => (is_int($v) || is_float($v)) && is_finite((float) $v) ? max(0.0, min(1.0, (float) $v)) : null;
  foreach ($m->covers as $c) { if (!is_object($c)) return null; $u = $c->u ?? false; if (!is_bool($u)) return null; $p = [];
    if (property_exists($c, 'p')) { if (!is_array($c->p) || count($c->p) < 6 || count($c->p) % 2 || ($all += count($c->p)) > 60000) return null; foreach ($c->p as $v) { if (($v = $n($v)) === null) return null; $p[] = $v; } $out[] = ['p' => $p, 'u' => $u]; continue; }
    foreach (['x', 'y', 'w', 'h'] as $k) { if (($v = $n($c->$k ?? null)) === null) return null; $p[] = $v; } $out[] = ['b' => $p, 'u' => $u]; } return $out;
}
/* The colored patches still in place, as parts to hide. They sit on the picture itself, under the covers, so uncovering a room does not show what a patch hides. */
const PATCH_INK = ['r' => [200, 38, 32], 'o' => [232, 130, 12], 'y' => [240, 205, 40], 'g' => [30, 138, 66], 'b' => [32, 84, 200], 'p' => [122, 62, 178], 'k' => [24, 26, 28], 'w' => [250, 250, 248]];
function patchesOf($m): ?array {
  if (!property_exists($m, 'patches') || $m->patches === null) return []; if (!is_array($m->patches) || count($m->patches) > 400) return null; $l = []; $ink = [];
  foreach ($m->patches as $p) { if (!is_object($p)) return null; if (($p->found ?? false) === true) continue; $z = (object) []; foreach (['x', 'y', 'w', 'h', 'p'] as $k) if (property_exists($p, $k)) $z->$k = $p->$k; $l[] = $z; $ink[] = is_string($p->c ?? null) && isset(PATCH_INK[$p->c]) ? $p->c : 'k'; }
  $l = coversOf((object) ['covers' => $l]); if ($l === null) return null; foreach ($l as $i => $_) $l[$i]['c'] = $ink[$i]; return $l;
}
function inside(array $c, float $x, float $y): bool {
  if (isset($c['b'])) { [$a, $b, $w, $h] = $c['b']; return $x >= $a && $x <= $a + $w && $y >= $b && $y <= $b + $h; } $p = $c['p']; $n = count($p); $in = false;
  for ($i = 0, $j = $n - 2; $i < $n; $j = $i, $i += 2) if (($p[$i + 1] > $y) !== ($p[$j + 1] > $y) && $x < ($p[$j] - $p[$i]) * ($y - $p[$i + 1]) / ($p[$j + 1] - $p[$i + 1]) + $p[$i]) $in = !$in; return $in;
}
function under(array $covers, float $x, float $y): bool { $hid = false; foreach ($covers as $c) if (inside($c, $x, $y)) $hid = !$c['u']; return $hid; }
/* hides and shows the parts one after the other; what is shown again is painted from the whole picture, kept beside it */
function paintCovers($flat, $whole, array $covers, int $w, int $h, int $dark, bool $own = true): void {
  imagesettile($flat, $whole); foreach ($covers as $c) { $ink = $own && isset($c['c']) ? imagecolorallocate($flat, ...PATCH_INK[$c['c']]) : $dark; $how = $c['u'] ? IMG_COLOR_TILED : $ink; $e = $c['u'] ? 0 : 1;
    if (isset($c['b'])) { [$x, $y, $cw, $ch] = $c['b']; imagefilledrectangle($flat, (int) floor($x * $w) - $e, (int) floor($y * $h) - $e, (int) ceil(($x + $cw) * $w) + ($e ?: -1), (int) ceil(($y + $ch) * $h) + ($e ?: -1), $how); continue; }
    $q = []; foreach ($c['p'] as $i => $v) $q[] = (int) round($v * ($i % 2 ? $h : $w)); if (PHP_VERSION_ID < 80000) imagefilledpolygon($flat, $q, intdiv(count($q), 2), $how); else imagefilledpolygon($flat, $q, $how);
    if ($e) { imagesetthickness($flat, 3); for ($i = 0, $j = count($q) - 2; $i < count($q); $j = $i, $i += 2) imageline($flat, $q[$j], $q[$j + 1], $q[$i], $q[$i + 1], $ink); imagesetthickness($flat, 1); } }
}
function coverKey(array $covers): string { return $covers ? substr(hash('sha256', enc($covers)), 0, 16) : 'all'; }
function sendImage(string $file, string $type): void { header('Content-Type: ' . $type); header('Content-Length: ' . filesize($file)); header('Cache-Control: private, max-age=86400'); header("Content-Security-Policy: default-src 'none'; sandbox"); header('Content-Disposition: inline'); readfile($file); exit; }
function image(): void {
  $u = me(); $id = $_GET['i'] ?? ''; if (!is_string($id) || !preg_match('/^[0-9a-f]{32}$/', $id)) stop('Not found.', 404); $r = one('SELECT * FROM images WHERE id=?', $id); $f = imgFile($id); if (!$r || !is_file($f)) stop('Not found.', 404);
  $own = (int) $r->owner === (int) $u->id; $as = $_GET['as'] ?? ''; if ($own && $as === '') sendImage($f, $r->type);      // as: the owner asks for it the way players of that mission get it
  foreach (($own ? q("SELECT body FROM docs WHERE owner=? AND id=? AND kind='mission'", $u->id, is_string($as) ? $as : '') : q("SELECT d.body FROM members m JOIN docs d ON d.owner=m.gm AND d.id=m.mid AND d.kind='mission' WHERE m.user=? AND m.gm=?", $u->id, $r->owner))->fetchAll() as $d) foreach (mapsOf(dec($d->body)) as $m) {
    if ($m->img !== $id || ($m->open ?? false) !== true) continue; $c = coversOf($m); $s = patchesOf($m); if ($c === null || $s === null) continue; if (!$c && !$s) sendImage($f, $r->type);
    if (!function_exists('imagecreatefromstring')) continue; $cut = $f . '.' . coverKey([...$s, ...$c, ...($fill = fillsOf($m))]) . '.jpg';
    if (!is_file($cut)) { @ini_set('memory_limit', '512M'); $g = @imagecreatefromstring((string) file_get_contents($f)); if (!$g) continue; $w = imagesx($g); $h = imagesy($g); $flat = imagecreatetruecolor($w, $h); imagefill($flat, 0, 0, imagecolorallocate($flat, 255, 255, 255)); imagecopy($flat, $g, 0, 0, 0, 0, $w, $h); $ink = imagecolorallocate($flat, 28, 32, 36);
      foreach ($fill as $z) { $q = []; foreach ($z['p'] as $i => $v) $q[] = (int) round($v * ($i % 2 ? $h : $w)); $how = imagecolorallocatealpha($flat, ...[...PATCH_INK[$z['c']], $z['f'] === 1 ? 83 : 0]); if (PHP_VERSION_ID < 80000) imagefilledpolygon($flat, $q, intdiv(count($q), 2), $how); else imagefilledpolygon($flat, $q, $how); } if ($s) paintCovers($flat, $flat, $s, $w, $h, $ink); $whole = imagecreatetruecolor($w, $h); imagecopy($whole, $flat, 0, 0, 0, 0, $w, $h); paintCovers($flat, $whole, $c, $w, $h, $ink);
      foreach (glob($f . '.*.jpg') ?: [] as $o) if (filemtime($o) < time() - 3600) @unlink($o); $tmp = $cut . '.' . bin2hex(random_bytes(4)); if (!imagejpeg($flat, $tmp, 86)) continue; rename($tmp, $cut); }
    sendImage($cut, 'image/jpeg'); }
  stop('Not found.', 404);
}
function upload(): array {
  global $box; $u = me(); slow("im:{$u->id}", 300, 3600); $raw = file_get_contents('php://input', false, null, 0, MAX_IMG + 1); if (strlen($raw) > MAX_IMG) stop('That picture is too large.', 413); $i = @getimagesizefromstring($raw);
  if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true) || $i[0] < 8 || $i[1] < 8 || $i[0] > 4000 || $i[1] > 4000) stop('That file is not a picture this site can use.'); $have = one('SELECT COUNT(*) AS n, COALESCE(SUM(size),0) AS b FROM images WHERE owner=?', $u->id); if ($have->n >= IMG_COUNT || $have->b + strlen($raw) > MAX_IMGS) stop('Your account has no room for more pictures. Remove some maps you no longer need first.', 413);
  if (!is_dir("$box/images") && !@mkdir("$box/images", 0700)) stop('Pictures are not set up on this server yet.', 503); $id = bin2hex(random_bytes(16)); if (file_put_contents(imgFile($id), $raw) !== strlen($raw)) { @unlink(imgFile($id)); stop('The server has no room for that picture.', 507); }
  q('INSERT INTO images VALUES(?,?,?,?,?,?,?)', $id, $u->id, $i[2] === IMAGETYPE_PNG ? 'image/png' : 'image/jpeg', $i[0], $i[1], strlen($raw), time()); tried("im:{$u->id}"); return ['img' => $id, 'w' => $i[0], 'h' => $i[1]];
}
/* once a day: pictures that no mission uses any more, and files left behind by deleted accounts */
function sweep(): void {
  foreach (q('SELECT id, owner FROM images WHERE made<?', time() - 2 * 86400)->fetchAll() as $r) if (!one("SELECT 1 FROM docs WHERE owner=? AND kind='mission' AND instr(body, ?)>0", $r->owner, $r->id)) dropImage($r->id);
  global $box; foreach (glob("$box/images/*") ?: [] as $f) if (filemtime($f) < time() - 86400 && !one('SELECT 1 FROM images WHERE id=?', substr(basename($f), 0, 32))) @unlink($f);
}
/* The Admin's drawings that are shared, cut off where they run under a cover or a patch. A drawing is a line through points (p), in shares of the picture. */
function inkOf($m): array {
  $l = []; $all = 0; foreach (array_slice(is_array($m->ink ?? null) ? $m->ink : [], 0, 1000) as $z) {
    if (!is_object($z) || ($z->open ?? false) !== true || !is_array($z->p ?? null) || count($z->p) < 4 || count($z->p) % 2 || ($all += count($z->p)) > 60000) continue; $p = []; foreach ($z->p as $v) { if (!(is_int($v) || is_float($v)) || !is_finite((float) $v)) continue 2; $p[] = max(0.0, min(1.0, (float) $v)); }
    $w = $z->w ?? 5; $l[] = ['p' => $p, 'c' => is_string($z->c ?? null) && isset(PATCH_INK[$z->c]) ? $z->c : 'r', 'w' => is_int($w) || is_float($w) ? max(1, min(30, (int) $w)) : 5] + (in_array($z->f ?? 0, [1, 2], true) && count($p) > 5 ? ['f' => $z->f] : []); }
  return $l;
}
function fillsOf($m): array { return array_values(array_filter(inkOf($m), fn($z) => isset($z['f']))); }
function inkFor($m, array $hid): array {
  $l = inkOf($m); if (!$hid || !$l) return $l; foreach ($l as $i => $_) unset($l[$i]['f']);      // here the fills are painted on the picture instead, under the covers (see image)
  if (!function_exists('imagecreatetruecolor')) return [];
  $w = 1000; $h = max(50, min(4000, (int) round(1000 * max(1, (int) ($m->h ?? 3)) / max(1, (int) ($m->w ?? 4))))); $g = imagecreatetruecolor($w, $h); $white = imagecolorallocate($g, 255, 255, 255); imagefill($g, 0, 0, $white); $o = imagecreatetruecolor($w, $h); imagefill($o, 0, 0, $white); paintCovers($g, $o, $hid, $w, $h, 0, false);
  $see = fn($x, $y) => (imagecolorat($g, min($w - 1, (int) ($x * $w)), min($h - 1, (int) ($y * $h))) & 255) > 128; $out = []; $left = 400000;
  foreach ($l as $z) { $p = $z['p']; $n = count($p); $run = []; $last = null; $end = function () use (&$run, &$out, $z) { if (count($run) > 2) $out[] = ['p' => $run] + $z; $run = []; };
    if ($see($p[0], $p[1])) { $run = [$p[0], $p[1]]; $last = [$p[0], $p[1]]; }
    for ($i = 2; $i < $n; $i += 2) { [$a, $b, $x, $y] = [$p[$i - 2], $p[$i - 1], $p[$i], $p[$i + 1]]; $k = max(1, (int) ceil(max(abs($x - $a) * $w, abs($y - $b) * $h) / 2)); if (($left -= $k) < 0) break 2;
      for ($j = 1; $j <= $k; $j++) { $u = round($a + ($x - $a) * $j / $k, 4); $v = round($b + ($y - $b) * $j / $k, 4); if ($see($u, $v)) { if (!$run) $run = [$u, $v]; $last = [$u, $v]; } elseif ($run) { array_push($run, ...$last); $end(); } }
      if ($run) array_push($run, $x, $y); }
    $end(); if (count($out) > 3000) break; } return $out;
}
/* what a player gets of the maps: only shared ones, only shared pins, and nothing that lies under a cover */
function mapsFor($x): array {
  $out = []; $t = fn($v, $n) => is_string($v) ? mb_substr($v, 0, $n) : ''; foreach (mapsOf($x) as $m) { if (($m->open ?? false) !== true) continue; $c = coversOf($m); $s = patchesOf($m); if ($c === null || $s === null) continue; $pins = [];
    foreach (is_array($m->pins ?? null) ? $m->pins : [] as $p) { if (!is_object($p) || ($p->open ?? false) !== true || !is_numeric($p->x ?? null) || !is_numeric($p->y ?? null) || under($c, (float) $p->x, (float) $p->y) || under($s, (float) $p->x, (float) $p->y)) continue; $pins[] = ['id' => $t($p->id ?? '', 40), 'x' => (float) $p->x, 'y' => (float) $p->y, 'label' => $t($p->label ?? '', 80), 'kind' => in_array($p->kind ?? '', ['a', 'm', 'n'], true) ? $p->kind : 'n']; }
    $out[] = ['id' => $t($m->id, 40), 'img' => $m->img, 'v' => coverKey($c || $s ? [...$s, ...$c, ...fillsOf($m)] : []), 'name' => $t($m->name ?? '', 100), 'kind' => ($m->kind ?? '') === 'h' ? 'h' : 'm', 'w' => (int) ($m->w ?? 0), 'h' => (int) ($m->h ?? 0), 'pins' => $pins, 'ink' => inkFor($m, [...$c, ...$s])]; } return $out;
}

/* What a player may see of a fight: the list the Admin's page prepared for players, with the record numbers taken out. Anyone hidden is not in that list,
   and the Admin's own copy of the fight, with everyone in it, is never sent. */
function fightFor($x, int $for) {
  $f = $x->fight ?? null; $p = is_object($f) ? ($f->pub ?? null) : null; if (!is_object($p) || ($p->on ?? false) !== true || in_array($x->status ?? '', ['done', 'fail'], true)) return null; $l = []; $now = -1; $mine = "a.x{$for}_";
  foreach (array_slice(is_array($p->list ?? null) ? $p->list : [], 0, 300) as $z) { if (!is_object($z) || !is_string($z->ref ?? null) || !is_string($z->name ?? null)) continue; if (is_string($p->now ?? null) && $p->now !== '' && $p->now === $z->ref) $now = count($l); $l[] = ['name' => mb_substr($z->name, 0, 80), 'down' => ($z->down ?? false) === true, 'agent' => ($z->agent ?? false) === true] + (str_starts_with($z->ref, $mine) ? ['mine' => mb_substr(substr($z->ref, strlen($mine)), 0, 64)] : []); }
  return ['round' => max(1, min(9999, (int) ($f->round ?? 1))), 'now' => $now, 'who' => $l];
}
/* ---- all that a player may see of a mission ---- */
/* the countdowns, counters and timers that are shared, without what happens at the end or the names of steps still to come */
function clocksFor($x): array {
  $l = []; if (in_array($x->status ?? '', ['done', 'fail'], true)) return $l; $n = fn($v, $hi) => is_int($v) || is_float($v) ? (int) max(0, min($hi, $v)) : 0; foreach (array_slice(is_array($x->clocks ?? null) ? $x->clocks : [], 0, 60) as $c) {
    if (!is_object($c) || ($c->open ?? false) !== true || !is_string($c->id ?? null) || !in_array($c->kind ?? '', ['down', 'up', 'time'], true)) continue; $o = ['id' => mb_substr($c->id, 0, 64), 'kind' => $c->kind, 'name' => is_string($c->name ?? null) ? mb_substr($c->name, 0, 60) : ''];
    if ($c->kind === 'time') $o += ['end' => $n($c->end ?? 0, 9e15), 'left' => $n($c->left ?? 0, 1e9)]; else { $v = $n($c->n ?? 0, 999); $s = is_array($c->steps ?? null) ? ($c->steps[$v] ?? '') : ''; $o += ['n' => $v, 'max' => max(1, $n($c->max ?? 1, 999)), 'step' => is_string($s) ? mb_substr($s, 0, 60) : '']; } $l[] = $o; }
  return $l;
}
/* the rewards on offer that are shared: what they are for and what they pay, not which objective they hang on or who was paid */
function rewardsFor($x): array {
  $l = []; $t = fn($v, $n) => is_string($v) ? mb_substr($v, 0, $n) : ''; foreach (array_slice(is_array($x->rewards ?? null) ? $x->rewards : [], 0, 200) as $z) { if (!is_object($z) || ($z->open ?? false) !== true) continue; $o = ['what' => $t($z->what ?? '', 120), 'task' => $t($z->task ?? '', 80), 'share' => ($z->share ?? false) === true, 'paid' => is_object($z->given ?? null)];
    foreach (['xp', 'ff', 'mp', 'rep', 'money'] as $k) if (is_int($z->$k ?? null) || is_float($z->$k ?? null)) $o[$k] = (int) max(-1e9, min(1e9, $z->$k)); $l[] = $o; } return $l;
}
function brief(int $gm, string $mid, $row, int $for): array {
  $x = dec($row->body); $t = fn($v, $n = 4000) => is_string($v) ? mb_substr($v, 0, $n) : ''; $open = fn($l) => array_values(array_filter(is_array($l) ? $l : [], fn($z) => is_object($z) && ($z->open ?? false) === true && is_string($z->id ?? null)));
  $team = []; foreach (q("SELECT d.owner, d.body, u.name AS who FROM docs d JOIN users u ON u.id=d.owner WHERE d.kind='agent' AND ((d.gm=? AND d.mid=?) OR d.owner=?)", $gm, $mid, $gm) as $r) {
    $a = dec($r->body); if ((int) $r->owner === $gm && ($a->mission ?? '') !== $mid || ($a->player ?? true) === false) continue; $team[] = ['name' => $t($a->name ?? '', 80) ?: ($t($a->code ?? '', 80) ?: 'Unnamed agent'), 'who' => (int) $r->owner === $gm ? $t($a->owner ?? '', 60) : $r->who]; }
  usort($team, fn($p, $q) => strcasecmp($p['name'], $q['name'])); $who = one('SELECT name FROM users WHERE id=?', $gm);
  return ['id' => "x{$gm}_{$mid}", 'kind' => 'mission', 'guest' => true, 'admin' => '', 'by' => $who->name, 'name' => $t($x->name ?? '', 80), 'rules' => in_array($x->rules ?? '', ['o', 's', 'n'], true) ? $x->rules : '', 'status' => $t($x->status ?? '', 10), 'when' => $t($x->when ?? '', 80), 'place' => $t($x->place ?? '', 100),
    'notes' => ($x->notesOpen ?? false) === true ? $t($x->notes ?? '', 12000) : '', 'goals' => array_map(fn($g) => ['id' => $t($g->id, 64), 'text' => $t($g->text ?? '', 400), 'done' => ($g->done ?? false) === true, 'open' => true], $open($x->goals ?? [])),
    'cards' => array_map(fn($c) => ['id' => $t($c->id, 64), 'name' => $t($c->name ?? '', 200), 'kind' => $t($c->kind ?? '', 20), 'text' => $t($c->text ?? '', 12000), 'open' => true], $open($x->cards ?? [])), 'team' => $team, 'maps' => mapsFor($x), 'fight' => fightFor($x, $for), 'clocks' => clocksFor($x), 'rewards' => rewardsFor($x)];
}

/* ---- what the page can ask for ---- */
$do = [
  'health' => fn($in) => ['ok' => (bool) db(), 'sqlite' => db()->query('SELECT sqlite_version()')->fetchColumn(), 'pictures' => function_exists('imagecreatefromstring')],
  'dropimage' => function ($in) { $u = me(); $i = $in->img ?? null; if (is_string($i) && one('SELECT 1 FROM images WHERE id=? AND owner=?', $i, $u->id)) dropImage($i); return ['ok' => true]; },
  'me' => function ($in) { $u = me(false); return ['me' => $u ? card($u) : null]; },
  'signup' => function ($in) {
    $ip = ip(); slow("up:$ip", 8, 3600); slow('up', 200, 86400); if (one('SELECT 1 FROM shut WHERE ip=? AND until>?', $ip, time())) stop('New accounts cannot be made from this connection right now.', 403); $e = email($in->email ?? null); $n = person($in->name ?? null); $p = secret($in->password ?? null); tried("up:$ip", 'up'); if (hostile($in->name ?? '') !== null) stop('Choose an ordinary name.');
    if (one('SELECT 1 FROM users WHERE email=?', $e)) stop('There is already an account with that email. Sign in instead, or reset the password.', 409);
    q('INSERT INTO users(email,name,pass,live,made) VALUES(?,?,?,?,?)', $e, $n, password_hash($p, PASSWORD_DEFAULT), bin2hex(random_bytes(12)), time()); $id = (int) db()->lastInsertId(); q('UPDATE users SET news=(SELECT COALESCE(MAX(stamp), 0) FROM posts) WHERE id=?', $id); enter($id); tell($id); return ['me' => card(one('SELECT * FROM users WHERE id=?', $id))];
  },
  'login' => function ($in) {
    $e = strtolower(text($in->email ?? '', 200)); $ip = ip(); slow("in:$ip:$e", 8, 900); slow("in:$ip", 40, 900); slow("in:$e", 60, 3600); $u = one('SELECT * FROM users WHERE email=?', $e); $p = is_string($in->password ?? null) ? $in->password : '';
    if (!password_verify($p, $u ? $u->pass : '$2y$10$WmQcDG0amrr8J/WtJJNKsuzo4tl/YCKa4D5kGkQ1o.oopRso7hpcS') || !$u) { tried("in:$ip:$e", "in:$ip", "in:$e"); stop('That email and password do not match.', 403); }
    if ($u->banned) stop(BANNED, 403);
    if (password_needs_rehash($u->pass, PASSWORD_DEFAULT)) q('UPDATE users SET pass=? WHERE id=?', password_hash($p, PASSWORD_DEFAULT), $u->id); enter((int) $u->id); return ['me' => card($u)];
  },
  'logout' => function ($in) { $t = $_COOKIE['stationchief'] ?? ''; if (is_string($t)) q('DELETE FROM sessions WHERE hash=?', hash('sha256', $t)); cookie('', 1); return ['ok' => true]; },
  'forgot' => function ($in) {
    global $local, $box; $e = email($in->email ?? null); $ip = ip(); slow("fg:$ip", 6, 3600); slow("fg:$e", 3, 3600); tried("fg:$ip", "fg:$e"); $u = one('SELECT * FROM users WHERE email=? AND banned=0', $e);
    if ($u) { $t = bin2hex(random_bytes(32)); q('DELETE FROM resets WHERE user=? OR until<?', $u->id, time()); q('INSERT INTO resets VALUES(?,?,?)', hash('sha256', $t), $u->id, time() + 3600); $link = ($local ? 'http://' . $_SERVER['HTTP_HOST'] . '/stationchief/' : HOME) . '#reset=' . $t;
      $body = "Someone asked to reset the password for your Station Chief account.\n\nTo choose a new password, open this link within the next hour:\n$link\n\nIf it wasn't you, ignore this message. Your password has not changed.\n";
      if ($local) file_put_contents($box . '/mail.txt', "To: $e\n$body"); elseif (!mail($e, 'Reset your Station Chief password', $body, "From: Station Chief <" . MAILFROM . ">\r\nContent-Type: text/plain; charset=utf-8", '-f' . MAILFROM)) error_log('stationchief: mail was not accepted'); }
    return ['ok' => true];
  },
  'reset' => function ($in) {
    slow('rs:' . ip(), 20, 3600); $t = is_string($in->token ?? null) ? $in->token : ''; $r = one('SELECT * FROM resets WHERE hash=? AND until>?', hash('sha256', $t), time()); if (!$r) { tried('rs:' . ip()); stop('That link has expired. Ask for a new one.', 403); }
    $p = secret($in->password ?? null); q('UPDATE users SET pass=? WHERE id=?', password_hash($p, PASSWORD_DEFAULT), $r->user); q('DELETE FROM resets WHERE user=?', $r->user); q('DELETE FROM sessions WHERE user=?', $r->user); enter((int) $r->user); return ['me' => card(one('SELECT * FROM users WHERE id=?', $r->user))];
  },
  'rename' => function ($in) { $u = me(); guard($u, $in->name ?? ''); q('UPDATE users SET name=? WHERE id=?', person($in->name ?? null), $u->id); foreach (q('SELECT gm, mid FROM members WHERE user=?', $u->id)->fetchAll() as $m) tell($m->gm, ...membersOf((int) $m->gm, $m->mid)); rev(); tell($u->id); return ['me' => card(one('SELECT * FROM users WHERE id=?', $u->id))]; },
  'password' => function ($in) { $u = me(); slow("pw:{$u->id}", 8, 900); if (!password_verify(is_string($in->old ?? null) ? $in->old : '', $u->pass)) { tried("pw:{$u->id}"); stop('The current password is not right.', 403); } q('UPDATE users SET pass=? WHERE id=?', password_hash(secret($in->password ?? null), PASSWORD_DEFAULT), $u->id); q('DELETE FROM sessions WHERE user=?', $u->id); enter((int) $u->id); return ['ok' => true]; },
  'close' => function ($in) {
    global $liveDir; $u = me(); slow("pw:{$u->id}", 8, 900); if (!password_verify(is_string($in->password ?? null) ? $in->password : '', $u->pass)) { tried("pw:{$u->id}"); stop('That password is not right.', 403); }
    foreach (q('SELECT gm, mid FROM members WHERE user=?', $u->id)->fetchAll() as $m) { q('INSERT INTO news VALUES(?,?,?)', $m->gm, $m->mid, "{$u->name} left as a player."); tell($m->gm); } foreach (q('SELECT DISTINCT user FROM members WHERE gm=?', $u->id)->fetchAll(PDO::FETCH_COLUMN) as $p) tell($p);
    foreach (q('SELECT id FROM images WHERE owner=?', $u->id)->fetchAll(PDO::FETCH_COLUMN) as $g) dropImage($g); q('DELETE FROM users WHERE id=?', $u->id); rev(); @unlink("$liveDir/{$u->live}.txt"); cookie('', 1); return ['ok' => true];
  },

  'sync' => function ($in) {
    $u = me(); $i = (int) $u->id; $since = (int) ($in->since ?? 0); $docs = []; $ids = [];
    foreach (q('SELECT id, rev, CASE WHEN rev>? THEN body END AS body FROM docs WHERE owner=?', $since, $i) as $r) { $ids[] = $r->id; if ($r->body !== null) $docs[] = ['id' => $r->id, 'rev' => (int) $r->rev, 'doc' => dec($r->body)]; }
    foreach (q('SELECT d.*, w.name AS who FROM docs d JOIN members m ON m.gm=d.gm AND m.mid=d.mid AND m.user=d.owner JOIN users w ON w.id=d.owner WHERE d.gm=?', $i)->fetchAll() as $r) {
      $id = "x{$r->owner}_{$r->id}"; $ids[] = $id; $new = $r->seen !== $r->body; if ($r->rev <= $since && !$new) continue; $one = ['id' => $id, 'rev' => (int) $r->rev, 'who' => $r->who, 'doc' => dec(forAdmin($r->body, $i, $r->mid))]; $one['doc']->id = $id;
      if ($new) { $one['was'] = $r->seen === null ? null : dec(forAdmin($r->seen, $i, $r->mid)); if ($one['was']) $one['was']->id = $id; q('UPDATE docs SET seen=body WHERE owner=? AND id=?', $r->owner, $r->id); } $docs[] = $one; }
    $briefs = []; foreach (q("SELECT m.gm, m.mid, d.body FROM members m JOIN docs d ON d.owner=m.gm AND d.id=m.mid AND d.kind='mission' WHERE m.user=?", $i)->fetchAll() as $r) $briefs[] = brief((int) $r->gm, $r->mid, $r, $i);
    $players = []; foreach (q('SELECT m.mid, u.id, u.name FROM members m JOIN users u ON u.id=m.user WHERE m.gm=? ORDER BY u.name', $i) as $r) $players[$r->mid][] = ['id' => (int) $r->id, 'name' => $r->name];
    $codes = []; foreach (q('SELECT mid, code FROM codes WHERE gm=?', $i) as $r) $codes[$r->mid] = $r->code; $news = q('SELECT mid, text FROM news WHERE gm=?', $i)->fetchAll(); if ($news) q('DELETE FROM news WHERE gm=?', $i);
    return ['rev' => nowRev(), 'now' => (int) round(microtime(true) * 1000), 'me' => card($u), 'docs' => $docs, 'ids' => $ids, 'briefs' => $briefs, 'players' => (object) $players, 'codes' => (object) $codes, 'news' => $news];
  },

  'save' => function ($in) {
    $u = me(); guard($u, $in); $i = (int) $u->id; [$own, $id] = split(is_string($in->id ?? null) ? $in->id : ''); if (!isId($id)) stop('That record is damaged.'); $theirs = $own !== 0; if ($theirs && $own === $i) stop('That record is damaged.'); $own = $own ?: $i;
    $r = one('SELECT * FROM docs WHERE owner=? AND id=?', $own, $id);
    if ($theirs && (!$r || (int) $r->gm !== $i || $r->kind !== 'agent' || !one('SELECT 1 FROM members WHERE gm=? AND mid=? AND user=?', $i, $r->mid, $own))) stop('That agent is no longer on your mission.', 403);
    if (property_exists($in, 'steps') && is_array($in->steps)) {
      if (!$r) stop('That record was deleted.', 410); $steps = $theirs ? dec(forPlayer(enc($in->steps), $i)) : $in->steps; $d = apply(dec($r->body), $steps); $d->id = $id;
    } else { if ($theirs) stop('That change could not be read.'); $d = $in->doc ?? null; if (!is_object($d) || ($d->id ?? null) !== $id) stop('That record is damaged.'); }
    $kind = kindOf($d); if ($r && $kind !== $r->kind) stop('That record is damaged.');
    if ($theirs) { $to = is_string($d->mission ?? null) ? $d->mission : ''; if ($to !== '') { [$g, $mid] = split($to); if ($g !== $i || !one("SELECT 1 FROM docs WHERE owner=? AND id=? AND kind='mission'", $i, $mid)) stop('That mission is not yours.', 403); q('INSERT OR IGNORE INTO members VALUES(?,?,?)', $i, $mid, $own); } }
    $body = enc($d); if (strlen($body) > MAX_DOC) stop('That is too large to save. Try a smaller photo.', 413);
    if (!$r) { $all = one('SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(body)),0) AS b FROM docs WHERE owner=?', $own); if ($all->n >= MAX_DOCS || $all->b + strlen($body) > MAX_ALL) stop('Your account is full. Delete something you no longer need first.', 413); }
    [$gm, $mid] = sharedOn($own, $d, $kind); $rev = rev(); $seen = $r->seen ?? null; $moved = $r && ((int) $r->gm !== (int) $gm || $r->mid !== $mid);
    if ($gm === null || $moved) $seen = null; if ($theirs && $gm !== null) $seen = $moved || $seen === null || $seen === $r->body ? $body : enc(apply(dec($seen), $steps));
    if (!$r) q('INSERT INTO docs VALUES(?,?,?,?,?,?,?,?)', $own, $id, $kind, $body, $seen, $gm, $mid, $rev); else q('UPDATE docs SET body=?, seen=?, gm=?, mid=?, rev=? WHERE owner=? AND id=?', $body, $seen, $gm, $mid, $rev, $own, $id);
    if ($r && $r->gm && $moved) { tell($r->gm, ...membersOf((int) $r->gm, $r->mid)); if (!$theirs) q('INSERT INTO news VALUES(?,?,?)', $r->gm, $r->mid, (text($d->name ?? '', 80) ?: text($d->code ?? '', 80) ?: 'An agent') . ' left the mission.'); }
    tell($own, $gm); if ($gm && (!$r || $moved)) tell(...membersOf((int) $gm, $mid)); if ($kind === 'mission') tell(...membersOf($own, $id)); elseif ($kind === 'agent' && !$theirs && isId($d->mission ?? null)) tell(...membersOf($own, $d->mission));
    $back = ['rev' => $rev]; if ($r && (int) ($in->base ?? 0) !== (int) $r->rev && !($theirs && $gm === null)) { $x = $theirs ? dec(forAdmin($body, $i, (string) $mid)) : $d; if ($theirs) $x->id = "x{$own}_{$id}"; $back['doc'] = $x; } return $back;
  },
  /* the Admin looks at a mission the way a player does: put together by the same brief() that players get */
  'preview' => function ($in) { $u = me(); $i = is_string($in->mission ?? null) ? $in->mission : ''; $r = one("SELECT body FROM docs WHERE owner=? AND id=? AND kind='mission'", $u->id, $i); if (!$r) stop('That mission is not saved in your account yet. Try again in a moment.', 404); return ['brief' => brief((int) $u->id, $i, $r, 0)]; },
  'del' => function ($in) {
    $u = me(); $i = (int) $u->id; $id = $in->id ?? null; if (!isId($id) || split($id)[0]) stop('Only its player can delete that agent.', 403); $r = one('SELECT * FROM docs WHERE owner=? AND id=?', $i, $id); if (!$r) return ['rev' => nowRev()];
    if ($r->kind === 'mission') { foreach (mapsOf(dec($r->body)) as $g) if (one('SELECT 1 FROM images WHERE id=? AND owner=?', $g->img, $i)) dropImage($g->img); foreach (membersOf($i, $id) as $p) tell($p); q('DELETE FROM members WHERE gm=? AND mid=?', $i, $id); q('DELETE FROM codes WHERE gm=? AND mid=?', $i, $id); q('UPDATE docs SET gm=NULL, mid=NULL, seen=NULL WHERE gm=? AND mid=?', $i, $id); }
    if ($r->gm) { $d = dec($r->body); q('INSERT INTO news VALUES(?,?,?)', $r->gm, $r->mid, (text($d->name ?? '', 80) ?: text($d->code ?? '', 80) ?: 'An agent') . ' was deleted by the player.'); tell($r->gm, ...membersOf((int) $r->gm, $r->mid)); }
    q('DELETE FROM docs WHERE owner=? AND id=?', $i, $id); $v = rev(); tell($i); return ['rev' => $v];
  },

  /* usage counts. No names, addresses or accounts are kept: visitors in a day are told apart by a scrambled mark whose key is thrown away the next day */
  'seen' => function ($in) {
    $u = me(false); $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? ''); if (($u && owns($u)) || $ua === '' || preg_match('/bot|crawl|spider|slurp|preview|headless|lighthouse|curl|python|facebookexternalhit/i', $ua)) return ['ok' => true];
    $w = 'st:' . ip(); if ((int) q('SELECT COUNT(*) FROM tries WHERE what=? AND t>?', $w, time() - 3600)->fetchColumn() >= 120) return ['ok' => true]; tried($w); $day = today(); $add = fn($k) => q('INSERT INTO stats VALUES(?,?,1) ON CONFLICT(day, k) DO UPDATE SET n=n+1', $day, $k);
    if (($in->first ?? false) === true) {
      $add('visits'); $add($u ? 'who:in' : 'who:out'); $add('on:' . (preg_match('/ipad|tablet/i', $ua) ? 'tablet' : (preg_match('/mobile|iphone|android/i', $ua) ? 'phone' : 'computer')));
      if (!($s = one('SELECT v FROM salt WHERE day=?', $day))) { q('DELETE FROM salt'); q('DELETE FROM visitors WHERE day<>?', $day); q('INSERT INTO salt VALUES(?,?)', $day, bin2hex(random_bytes(32))); $s = one('SELECT v FROM salt WHERE day=?', $day); }
      $v = substr(hash_hmac('sha256', ip() . '|' . $ua, $s->v), 0, 24); if (q('INSERT OR IGNORE INTO visitors VALUES(?,?)', $day, $v)->rowCount()) $add('people');
      $f = is_string($in->from ?? null) ? strtolower($in->from) : ''; $f = preg_replace('/^(www|m|l|lm)\./', '', $f); if ($f !== '' && (strlen($f) > 60 || !preg_match('/^[a-z0-9-]+(\.[a-z0-9-]+)+$/', $f))) $f = 'other'; if ($f !== '' && !one('SELECT 1 FROM stats WHERE day=? AND k=?', $day, "from:$f") && (int) q("SELECT COUNT(*) FROM stats WHERE day=? AND k LIKE 'from:%'", $day)->fetchColumn() >= 40) $f = 'other'; $add('from:' . ($f === '' ? 'direct' : $f));
    }
    $did = is_array($in->did ?? null) ? array_slice(array_unique(array_filter($in->did, 'is_string')), 0, 12) : []; foreach ($did as $k) if (in_array($k, ['game:o', 'game:c', 'game:s', 'game:n', 'do:ops', 'do:hench', 'do:vill', 'do:help', 'do:sample', 'do:roll', 'do:store', 'do:fight', 'do:list', 'do:dossier'], true)) $add($k); return ['ok' => true];
  },

  /* for the site owner only */
  'usage' => function ($in) { boss(); $from = (new DateTimeImmutable('now', new DateTimeZone('America/Los_Angeles')))->modify('-89 days')->format('Y-m-d'); $n = []; foreach (q('SELECT day, k, n FROM stats WHERE day>=? ORDER BY day', $from)->fetchAll() as $r) $n[$r->day][$r->k] = (int) $r->n;
    $new = []; foreach (q('SELECT made FROM users WHERE id<>1 AND made>?', time() - 91 * 86400)->fetchAll(PDO::FETCH_COLUMN) as $t) { $d = today((int) $t); $new[$d] = ($new[$d] ?? 0) + 1; } return ['today' => today(), 'since' => one('SELECT MIN(day) AS d FROM stats')->d, 'days' => (object) $n, 'new' => (object) $new, 'accounts' => (int) q('SELECT COUNT(*) FROM users WHERE id<>1')->fetchColumn()]; },
  'posts' => fn($in) => posts(me(false)),
  'postseen' => function ($in) { $u = me(); q('UPDATE users SET news=MAX(news, MIN(?, (SELECT COALESCE(MAX(stamp), 0) FROM posts))) WHERE id=?', (int) ($in->stamp ?? 0), $u->id); return ['ok' => true]; },
  'postsave' => function ($in) {
    $u = boss(); posts($u); $i = (int) ($in->id ?? 0); $k = ($in->kind ?? '') === 'note' ? 'note' : 'update'; $t = text($in->title ?? '', 120); $b = is_string($in->body ?? null) ? mb_substr(trim(preg_replace('/[\x00-\x08\x0b-\x1f\x7f]+/u', '', $in->body) ?? ''), 0, 8000) : ''; if ($t === '' || $b === '') stop('Give it a heading and some words.'); if (hostile([$t, $b]) !== null) stop('That text looks like program code, so it was not saved.');
    $s = 1 + (int) q('SELECT COALESCE(MAX(stamp), 0) FROM posts')->fetchColumn(); $show = !empty($in->show); if ($i) { if (!one('SELECT 1 FROM posts WHERE id=? AND hidden=0', $i)) stop('That one is gone.', 404); q('UPDATE posts SET title=?, body=?' . ($show ? ', stamp=' . $s : '') . ' WHERE id=?', $t, $b, $i); } else q('INSERT INTO posts(kind, day, version, title, body, stamp) VALUES(?,?,?,?,?,?)', $k, today(), $k === 'update' ? text($in->version ?? '', 20) : '', $t, $b, $show ? $s : 0);
    return posts($u); },
  'postdrop' => function ($in) { $u = boss(); q('UPDATE posts SET hidden=1 WHERE id=?', (int) ($in->id ?? 0)); return posts($u); },
  /* bug reports: anyone may send one; only the site owner reads them */
  'bug' => function ($in) {
    global $local, $box; $ip = ip(); slow("bug:$ip", 6, 3600); slow('bug', 120, 86400); if (one('SELECT 1 FROM shut WHERE ip=? AND until>?', $ip, time())) stop('Reports cannot be sent from this connection right now.', 403); if (text($in->more ?? '', 10) !== '') return ['ok' => true];      // a robot filled the hidden box
    $w = is_string($in->text ?? null) ? mb_substr(trim(preg_replace('/[\x00-\x08\x0b-\x1f\x7f]+/u', ' ', $in->text) ?? ''), 0, 4000) : ''; if (mb_strlen($w) < 10) stop('Please say a little more.'); $m = text($in->mail ?? '', 200); if ($m !== '') $m = email($m);
    $u = me(false); if ($u) guard($u, $w); elseif (hostile($w) !== null) stop('That looks like program code. Please describe the problem in plain words.'); tried("bug:$ip", 'bug'); $f = fn($k, $n) => text($in->$k ?? '', $n); $sort = in_array($in->sort ?? '', ['bug', 'idea', 'note'], true) ? $in->sort : 'bug'; $what = ['bug' => 'reported a bug in', 'idea' => 'asked for a feature in', 'note' => 'sent feedback about'][$sort];
    q('INSERT INTO bugs(t, user, text, mail, page, rules, version, source, browser, errors, sort) VALUES(?,?,?,?,?,?,?,?,?,?,?)', time(), $u ? $u->id : null, $w, $m, $f('page', 120), $f('rules', 60), $f('version', 20), $f('from', 20), text($_SERVER['HTTP_USER_AGENT'] ?? '', 250), $f('errors', 900), $sort); q('DELETE FROM bugs WHERE id NOT IN (SELECT id FROM bugs ORDER BY done, id DESC LIMIT 1000)');
    $boss = one('SELECT email FROM users WHERE id=1 AND banned=0'); if ($boss && !(int) q("SELECT COUNT(*) FROM tries WHERE what='bugmail' AND t>?", time() - 3600)->fetchColumn()) {      // at most one notice an hour
      tried('bugmail'); $body = "Someone $what Station Chief:\n\n$w\n\nPage: " . $f('page', 80) . "\nVersion: " . $f('version', 20) . ($m !== '' ? "\nReply to: $m" : '') . "\n\nAll reports are under your account button, in Bugs and ideas.\n"; if ($local) file_put_contents($box . '/mail.txt', "To: {$boss->email}\n$body"); elseif (!mail($boss->email, ['bug' => 'Station Chief: new bug report', 'idea' => 'Station Chief: new feature request', 'note' => 'Station Chief: new feedback'][$sort], $body, "From: Station Chief <" . MAILFROM . ">\r\nContent-Type: text/plain; charset=utf-8", '-f' . MAILFROM)) error_log('stationchief: bug mail was not accepted'); }
    return ['ok' => true];
  },
  'bugs' => function ($in) { $u = boss(); $i = (int) ($in->id ?? 0); if ($i) match ($in->do ?? '') { 'done' => q('UPDATE bugs SET done=1 WHERE id=?', $i), 'open' => q('UPDATE bugs SET done=0 WHERE id=?', $i), 'drop' => q('DELETE FROM bugs WHERE id=?', $i), default => null }; return ['list' => q('SELECT b.*, u.name AS who, u.email AS account FROM bugs b LEFT JOIN users u ON u.id=b.user ORDER BY b.done, b.id DESC LIMIT 300')->fetchAll(), 'me' => card($u)]; },
  'accounts' => function ($in) { boss(); $n = fn($s) => (int) q('SELECT COUNT(*) FROM users WHERE last>?', time() - $s)->fetchColumn(); return ['all' => (int) q('SELECT COUNT(*) FROM users')->fetchColumn(), 'week' => $n(7 * 86400), 'day' => $n(86400), 'list' => q("SELECT u.id, u.name, u.email, u.made, u.last, u.banned, u.why, (SELECT COUNT(*) FROM docs d WHERE d.owner=u.id AND d.kind='agent') AS agents FROM users u ORDER BY u.banned DESC, u.last DESC LIMIT 500")->fetchAll()]; },
  'suspend' => function ($in) { $u = boss(); $x = one('SELECT * FROM users WHERE id=?', (int) ($in->id ?? 0)); if (!$x || (int) $x->id === (int) $u->id) stop('That account cannot be suspended.'); ban($x, 'Suspended by the site owner.'); return ['ok' => true]; },
  'restore' => function ($in) { boss(); $x = one('SELECT * FROM users WHERE id=?', (int) ($in->id ?? 0)); if (!$x) stop('That account is gone.', 404); q("UPDATE users SET banned=0, why='' WHERE id=?", $x->id); q('DELETE FROM shut WHERE ip=?', $x->ip); return ['ok' => true]; },

  'invite' => function ($in) {
    $u = me(); $i = (int) $u->id; $m = $in->mission ?? null; if (!isId($m) || !one("SELECT 1 FROM docs WHERE owner=? AND id=? AND kind='mission'", $i, $m)) stop('That mission is not yours.', 403); q('DELETE FROM codes WHERE gm=? AND mid=?', $i, $m); if (($in->off ?? false) === true) { rev(); tell($i); return ['code' => '']; }
    $abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; $c = ''; for ($n = 0; $n < 10; $n++) $c .= $abc[random_int(0, 30)]; q('INSERT INTO codes VALUES(?,?,?)', $i, $m, $c); rev(); tell($i); return ['code' => $c];
  },
  'join' => function ($in) {
    $u = me(); $i = (int) $u->id; slow("jn:$i", 15, 900); slow('jn:' . ip(), 40, 900); $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', is_string($in->code ?? null) ? $in->code : '') ?? ''); $r = one("SELECT c.gm, c.mid FROM codes c JOIN docs d ON d.owner=c.gm AND d.id=c.mid WHERE c.code=?", $c);
    if (!$r) { tried("jn:$i", 'jn:' . ip()); stop('No mission uses that code. Check it with your Admin.', 404); } if ((int) $r->gm === $i) stop('That is your own mission. Give the code to your players.', 409);
    if (!one('SELECT 1 FROM members WHERE gm=? AND mid=? AND user=?', $r->gm, $r->mid, $i)) { if (count(membersOf((int) $r->gm, $r->mid)) >= 60) stop('That mission is full.', 409); q('INSERT INTO members VALUES(?,?,?)', $r->gm, $r->mid, $i); q('INSERT INTO news VALUES(?,?,?)', $r->gm, $r->mid, "{$u->name} joined as a player."); }
    rev(); tell($i, $r->gm); return ['mission' => "x{$r->gm}_{$r->mid}"];
  },
  'leave' => function ($in) {                              // a player leaves, or the Admin removes one; their agents stay their own
    $u = me(); $i = (int) $u->id; [$gm, $mid] = split(is_string($in->mission ?? null) ? $in->mission : ''); if ($gm) $p = $i; else { $gm = $i; $p = (int) ($in->player ?? 0); } if (!isId($mid) || !one('SELECT 1 FROM members WHERE gm=? AND mid=? AND user=?', $gm, $mid, $p)) return ['ok' => true];
    $who = one('SELECT name FROM users WHERE id=?', $p); foreach (q('SELECT id, body FROM docs WHERE owner=? AND gm=? AND mid=?', $p, $gm, $mid)->fetchAll() as $r) { $d = dec($r->body); $d->mission = ''; q('UPDATE docs SET body=?, gm=NULL, mid=NULL, seen=NULL, rev=? WHERE owner=? AND id=?', enc($d), rev(), $p, $r->id); }
    $all = membersOf($gm, $mid); q('DELETE FROM members WHERE gm=? AND mid=? AND user=?', $gm, $mid, $p); q('INSERT INTO news VALUES(?,?,?)', $gm, $mid, $p === $i ? "{$who->name} left as a player." : "{$who->name} was removed as a player."); rev(); tell($gm, ...$all); return ['ok' => true];
  },
];

try {
  $a = $_GET['a'] ?? ''; if ($a === 'img' && $_SERVER['REQUEST_METHOD'] === 'GET') image(); if ($a === 'upload' && $_SERVER['REQUEST_METHOD'] === 'POST' && ($_SERVER['HTTP_X_STATION_CHIEF'] ?? '') === '1') out(upload());
  if ($a === 'health' && $_SERVER['REQUEST_METHOD'] === 'GET') out(['ok' => (bool) db(), 'pictures' => function_exists('imagecreatefromstring')]);
  if (!is_string($a) || !isset($do[$a])) stop('Not found.', 404);
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_STATION_CHIEF'] ?? '') !== '1') stop('Not found.', 404);       // another web site cannot send this header
  if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_BODY) stop('That is too large to save. Try a smaller photo.', 413);
  $raw = file_get_contents('php://input', false, null, 0, MAX_BODY + 1); if (strlen($raw) > MAX_BODY) stop('That is too large to save. Try a smaller photo.', 413);
  try { $in = $raw === '' ? new stdClass : dec($raw); } catch (JsonException $e) { stop('That could not be read.'); } if (!is_object($in)) stop('That could not be read.');
  db()->exec('BEGIN IMMEDIATE'); try { $r = $do[$a]($in); db()->exec('COMMIT'); } catch (Stop $e) { db()->exec('COMMIT'); throw $e; } catch (Throwable $e) { db()->exec('ROLLBACK'); throw $e; }      // a refusal still counts as a try
  spread(); if ($a === 'sync') spare(); out($r);
} catch (Stop $e) { try { spread(); } catch (Throwable $x) {} out(['error' => $e->getMessage()] + $e->more, $e->getCode()); }
catch (Throwable $e) { error_log('stationchief: ' . $e->getMessage() . ' at ' . $e->getLine()); out(['error' => 'The server had a problem. Try again in a moment.'], 500); }
