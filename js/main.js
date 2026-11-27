// --------------------------------------------------
// 外部ライブラリ（Three.js関連）の読み込み
// --------------------------------------------------

// 3Dを描画するための基本機能（本体）を読み込む
import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

// マウスやタッチ操作でカメラを動かすためのプラグインを読み込む
import { OrbitControls } from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/controls/OrbitControls.js";

// Blenderなどで作った「GLB / GLTF形式」の3Dモデルを読み込むためのローダーを読み込む
import { GLTFLoader } from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

// HDR（超高画質ライトデータ）を読み込むための専用ローダー
import { RGBELoader } from
  'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/RGBELoader.js';



// ---------------------------------------
// シーン・カメラ・レンダラーの初期設定
// -----------------------------------------
const scene = new THREE.Scene();
// 3Dオブジェクトやライトを配置するための「仮想空間」を作成。ここに何も追加しなければ、画面は真っ暗なまま。

scene.background = new THREE.Color(0xeeeeee); 
// 背景を明るいグレーにする例

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
// 空間を覗く「カメラ」を設定。遠くのものが小さく見える遠近法（透視投影）のカメラ。4つの引数は以下の意味。
// 75（視野角 / FOV）: カメラが映す角度（度数）。数値が大きいほど広角になり、広い範囲が映る。
// window.innerWidth / window.innerHeight（アスペクト比）: 画面の縦横比。ブラウザのサイズに合わせることで、モデルが縦長や横長に歪むのを防ぐ
// 0.1（ニアクリップ）: カメラからこの距離より近いものは描画されない。
// 1000（ファークリップ）: カメラからこの距離より遠いものは描画されない。

camera.position.set(3, 2, 6);
// カメラの位置を (X, Y, Z) 座標で指定。初期状態ではカメラもモデルも原点 (0, 0, 0)。

const renderer = new THREE.WebGLRenderer({ antialias: true });
// 3D空間のデータを計算し、2Dの画面（ピクセル）として描き出す「レンダラー（映写機）」を作る。
// antialias: true を指定すると、モデルの輪郭のギザギザ（ジャギー）が滑らかに

renderer.setSize(window.innerWidth, window.innerHeight);
// 描画するキャンバスのサイズを、ブラウザの表示領域いっぱいに設定

const $container = $('#canvas-container');
// $containerはただの変数  jQueryを使った変数と分かるように$をつけてる
$container.append(renderer.domElement);
// Three.jsが作成した3D描画用の画面を、HTMLの #canvas-container の中に埋め込む処理

// マウスやドラッグ操作でカメラを動かせるようにする
const controls = new OrbitControls(camera, renderer. domElement);
controls.enableDamping = true; // カメラの動きを滑らかにする（慣性）



// --------------------------------------------------------
// ライトの追加（これがないとモデルが真っ黒に）
// --------------------------------------------------------
const light = new THREE.DirectionalLight(0xffffff, 2);
// 太陽光のように、特定の方向から均等に降り注ぐ「平行光源」を作る。引数は (光の色, 光の強さ) 0xffffff は白色

light.position.set(5, 5, 5);
// ライトを置く座標。斜め右上（X=5, Y=5, Z=5）から原点に向かって光を当て、立体的な陰影を

scene.add(light);
// 作成したライトを舞台（シーン）に追加

scene.add(new THREE.AmbientLight(0xffffff, 0.5));
// 空間全体を均一に照らす「環境光」を追加。弱い環境光で全体を底上げして影の部分も見やすく

// HDR環境マップ（360度写真の光データ）を読み込む
const rgbeLoader = new RGBELoader();
rgbeLoader.load(
  "./img/relax_inn_seaview_suite_1k.hdr",
  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping; // 360度球体としてマッピング
    
    // scene.background = texture; // もし背景も360度景色にしたい場合はこのコメントを外す
    scene.environment = texture;   // この光のデータを3Dモデルの反射や金属光沢に反映させる
  }
);



// ----------------------------------------------------------
// GLBファイルの読み込み
// -----------------------------------------------------------
let model; 
// クリックやホバーの判定で使うため、外側で宣言しておく

const loader = new GLTFLoader();
// glTF / GLB形式のファイルを解析してThree.jsで扱えるデータに変換する専用のローダーを準備

// loader.load( パス, 完了時の処理, 進捗時の処理, エラー時の処理 );
loader.load(
  'img/cube.glb', // GLBファイルのパス
  (gltf) => {
    // (gltf) => { ... }（第2引数）: 読み込みが正常に完了したときに自動で呼ばれる関数。
    // 読み込まれたデータは gltf というオブジェクトに入っている。

    model = gltf.scene; // 外側で宣言済み
    // model = gltf.scene; で、モデル本体（メッシュやグループ）を取り出す。

    scene.add(model); // シーンに追加
  },
  undefined,
//  undefined（第3引数）: 読み込み途中の進捗（何%完了したか）を受け取る関数を指定する場所
// 今回は省略しているため undefined に。
  (error) => {
    // (error) => { ... }（第4引数）: ファイルが見つからない、壊れているなどのエラーが起きたときに呼ばれ、
    // コンソールにエラー内容を表示
    console.error('読み込みエラー:', error);
  }
);


// ----------------------------------------------------------
// マウス判定（ホバー時のカーソル変更 ＆ ドラッグ誤爆防止）
// ・マウスカーソルが3Dモデルに触れているかどうかの判定
// ・カメラ回転のドラッグ操作と、純粋なクリック操作の区別
// -----------------------------------------------------------
const raycaster = new THREE.Raycaster();
// カメラからマウスの位置に向かって目に見えない光線（レーザー）を飛ばし、
// 3D空間のどの物体にぶつかったかを調べる「光線判定機」を作る

const mouse = new THREE.Vector2();
// マウスの位置（X座標とY座標の2つの数値）を入れておくための専用の箱を用意

let pointerDownPos = { x: 0, y: 0 }; // マウスを押した位置を記録
// マウスのボタンを押した瞬間の画面上の位置（ピクセル単位）を一時的に記憶しておく変数
// 後で「どれだけドラッグしたか」を計算するのに使用

// マウスを動かしたときの処理（ホバー判定）
window.addEventListener('pointermove', (event) => {
     // pointermove: マウスが動く（またはスマホで指を滑らせる）たびに毎回実行
    // ※mousemove ではなく pointermove を使うことで、PCのマウスとスマホのタッチ操作の両方に対応

  if (!model) return;
// if (!model) return; GLBモデルは非同期で読み込まれるため、
// 読み込み完了前にマウスを動かしてエラーになるのを防ぐ安全装置
   
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
// ブラウザのマウス座標（event.clientX, clientY）は、左上が (0, 0)、右下が (画面幅, 画面高さ) というピクセル値
// 一方、Three.jsのカメラは、画面の中央が (0, 0)、左端が -1、右端が +1、上が +1、下が -1 という「正規化デバイス座標」
// この2行の計算式で、ブラウザの座標をThree.jsの座標に翻訳（Y軸は上下が逆なのでマイナス - が）。

  raycaster.setFromCamera(mouse, camera);
// 今の camera の位置から、変換した mouse の座標に向かってレーザーを飛ばす準備をしろという命令

  const intersects = raycaster.intersectObject(model, true);
//  実際にレーザーを飛ばし、model に当たった結果を intersects という配列（リスト）に受け取る
// 第2引数の true は「再帰的（さいきてき）に調べる」という意味
// GLBモデルは複数のパーツ（親グループの中に子メッシュが入っている構造）になっていることが多いため、
// true にすることで中の細かいパーツまで漏れなく当たり判定を行う。
// レーザーがモデルを貫通して複数のパーツに当たった場合、カメラに近い順番で配列に入る
// つまり intersects[0] が一番手前で触れたパーツ

  // モデルにカーソルが乗っていたら指マーク、外れたら通常の矢印に戻す
  document.body.style.cursor = intersects.length > 0 ? 'pointer' : 'default';
// intersects.length > 0 は「1つ以上のパーツにレーザーが当たっている（＝カーソルがモデルの上にある）」という意味
// 三項演算子（条件 ? 真のとき : 偽のとき）を使い、当たっていれば指マーク（'pointer'）、
// 外れていれば通常の矢印（'default'）にカーソルの見た目を切り替え
});


// OrbitControls を使っていると、「モデルを回転させようとドラッグして指を離した瞬間」も
// ブラウザは「クリックされた」と判断する。それを防ぐのがこの2つのイベント

// マウスボタンを押した瞬間の位置を記録
window.addEventListener('pointerdown', (event) => {
 // jQuery の書き方  $(window).on('pointerdown', function(event) ｛
  pointerDownPos.x = event.clientX;
  pointerDownPos.y = event.clientY;
});
// pointerdown: マウスのボタンを押し込んだ（または画面に指が触れた）瞬間のピクセル座標を pointerDownPos に保存

// マウスボタンを離したときの処理（クリック判定）
window.addEventListener('pointerup', (event) => {
    //  pointerup: ボタンを離した瞬間に実行
  if (!model) return;

  // 押した位置と離した位置の距離を計算
  const moveDistance = Math.hypot(
    event.clientX - pointerDownPos.x,
    event.clientY - pointerDownPos.y
// Math.hypot(横の移動距離, 縦の移動距離):三平方の定理を使って、
// 押した地点から離した地点までの直線距離（何ピクセル動いたか）を一発で計算してくれるJavaScriptの便利な関数
  );

// 5px以上動かしていたら「カメラ回転のドラッグ」とみなして何もしない
  if (moveDistance > 5) return;
// if (moveDistance > 5) return;「5ピクセルより大きく動いていたら、
// それはクリックではなくカメラを回すためのドラッグ操作だ」と判断し、return でここで処理を強制終了
// 人間の手はクリックするときでも1〜2px微妙にブレることがあるため、0 ではなく 5 くらいに余裕を持たせるのがコツ


  // --- ここから下は「純粋なクリック」のときだけ実行される ---
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObject(model, true);

  if (intersects.length > 0) {
    console.log('クリックされたパーツ:', intersects.object.name);
    // 次のステップでここに色変更の処理を入れます！
  }
});



// -------------------------------------------------------------
// 描画ループ 静止画ではなく、連続して画面を描画し続けるための仕組み
// ---------------------------------------------------------------
function animate() {    // 1フレーム（1コマ）分の描画を行う関数を定義

  requestAnimationFrame(animate);
// ブラウザの画面更新タイミング（通常は1秒間に60回＝60fps）に合わせて、
// animate 関数を何度も繰り返し呼び出す。これにより、パラパラ漫画のように滑らかなアニメーションやカメラ移動が可能に。

  renderer.render(scene, camera);
// 「この scene（舞台）を、この camera（視点）から見た映像として画面に描き出す」という命令。
// GLBの読み込みは非同期で行われるため、読み込み完了後にモデルが画面に現れるのも、このループが回り続けているから
}

animate();
// 最初に1回だけこの関数を実行し、ループの歯車を回し始める
