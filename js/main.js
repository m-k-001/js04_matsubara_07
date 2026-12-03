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


// -------------------------------------------------------------
// firebaseとの通信
// ---------------------------------------------------------------

// Firestore を使うための関数を読み込む
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  doc,
  setDoc,
  onSnapshot,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// データベースとやりとりするための db
const db = getFirestore();

// 【Firebase標準】 の doc() 関数「Firestore上の保存先（データ住所）を特定して参照を作る関数」
const gameDocRef = doc(db, "games", "room1");
// db（データベース本体）
// "games"（その中の games フォルダ）
// "room1"（さらにその中の room1 ファイル）




// ---------------------------------------
// シーン・カメラ・レンダラーの初期設定
// -----------------------------------------
const scene = new THREE.Scene();
// 3Dオブジェクトやライトを配置するための「仮想空間」を作成。ここに何も追加しなければ、画面は真っ暗なまま。

// scene.background = new THREE.Color(0x222222);
// 背景色を設定

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
// 空間を覗く「カメラ」を設定。遠くのものが小さく見える遠近法（透視投影）のカメラ。4つの引数は以下の意味。
// 75（視野角 / FOV）: カメラが映す角度（度数）。数値が大きいほど広角になり、広い範囲が映る。
// window.innerWidth / window.innerHeight（アスペクト比）: 画面の縦横比。ブラウザのサイズに合わせることで、モデルが縦長や横長に歪むのを防ぐ
// 0.1（ニアクリップ）: カメラからこの距離より近いものは描画されない。
// 1000（ファークリップ）: カメラからこの距離より遠いものは描画されない。

camera.position.set(3, -3, 6);
// カメラの位置を (X, Y, Z) 座標で指定。初期状態ではカメラもモデルも原点 (0, 0, 0)。

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
// 3D空間のデータを計算し、2Dの画面（ピクセル）として描き出す「レンダラー（映写機）」を作る。
// antialias: true を指定すると、モデルの輪郭のギザギザ（ジャギー）が滑らかに
// alpha: true 「透明度（アルファチャンネル）」を持てるように

renderer.setSize(window.innerWidth, window.innerHeight);
// 描画するキャンバスのサイズを、ブラウザの表示領域いっぱいに設定
// 動くタイミング：ページを開いた最初の1回だけ,作ったばかりのレンダラーに「最初の画面の大きさ」を教える

const $container = $('#canvas-container');
// $containerはただの変数  jQueryを使った変数と分かるように$をつけてる
$container.append(renderer.domElement);
// Three.jsが作成した3D描画用の画面を、HTMLの #canvas-container の中に埋め込む処理

// マウスやドラッグ操作でカメラを動かせるようにする
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; // カメラの動きを滑らかにする（慣性）

// レスポンシブ対応のため
// 【jQuery 標準機能】ブラウザのウィンドウサイズが変更された瞬間に毎回実行されるイベント処理
$(window).on('resize', function () {

  // 【Three.js 標準プロパティ】新しい画面の「幅 ÷ 高さ」を計算し、カメラの縦横比（アスペクト比）を上書きする。
  camera.aspect = window.innerWidth / window.innerHeight;

  // 【Three.js 標準メソッド】変更したアスペクト比をカメラの投影計算（レンズの見え方）に反映させる。※これを忘れるとモデルが縦横に歪む。
  camera.updateProjectionMatrix();

  // Three.js 標準メソッド】映写機（レンダラー）が描き出すキャンバスのサイズも、新しい画面いっぱいの大きさに更新する
  renderer.setSize(window.innerWidth, window.innerHeight);
  // 動くタイミング：ユーザーがウィンドウの大きさを変えたときだけ。
});



// --------------------------------------------------------
// ライトの追加（これがないとモデルが真っ黒に）
// --------------------------------------------------------
const light = new THREE.DirectionalLight(0xffffff, 0.8);
// 太陽光のように、特定の方向から均等に降り注ぐ「平行光源」を作る。引数は (光の色, 光の強さ) 0xffffff は白色

light.position.set(5, -5, -5);
// ライトを置く座標。斜め右上（X=5, Y=5, Z=5）から原点に向かって光を当て、立体的な陰影を

scene.add(light);
// 作成したライトを舞台（シーン）に追加

scene.add(new THREE.AmbientLight(0xffffff, 0.3));
// 空間全体を均一に照らす「環境光」を追加。弱い環境光で全体を底上げして影の部分も見やすく

// HDR環境マップ（360度写真の光データ）を読み込む
const rgbeLoader = new RGBELoader();
rgbeLoader.load(
  "./img/canary_wharf_1k.hdr",
  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping; // 360度球体としてマッピング

    // scene.background = texture; // もし背景も360度景色にしたい場合はこのコメントを外す
    scene.environment = texture;
    // この光のデータを3Dモデルの反射や金属光沢に反映させる
  }
);



// ----------------------------------------------------------
// GLBファイルの読み込み
// -----------------------------------------------------------
let model;
// クリックやホバーの判定で使うため、外側で宣言しておく

const cubeMap = {};
// ID("x_y_z") をキーにした管理オブジェクト 注オブジェクト連想配列を作っていいる
// ゲーム状態（座標・所有者など）をIDで管理する台帳。
// Three.jsのMesh自体はゲームデータを持たないため、userData.cubeId と mesh 参照で相互に紐付ける。


//現在のターン（プレイヤー1か2か）と、それぞれのテーマカラーを管理する変数 
let currentPlayer = 1;
const PLAYER_COLORS = { 1: 0xFFE800, 2: 0xB538FF };
// （1: 赤, 2: 青）


let isGameOver = false;
// ゲームがすでに終わっているかどうかを記憶するフラグ（スイッチ）
// ゲーム中は false、終了した瞬間に true に


const clickableMeshes = [];
// Raycaster（クリック判定）用のメッシュ配列

const loader = new GLTFLoader();
// glTF / GLB形式のファイルを解析してThree.jsで扱えるデータに変換する専用のローダーを準備【標準機能】

// loader.load( パス, 完了時の処理, 進捗時の処理, エラー時の処理 );
loader.load(
  'img/cube.glb', // GLBファイルのパス
  (gltf) => {
    // (gltf) => { ... }（第2引数）: 読み込みが正常に完了したときに自動で呼ばれる関数。
    // 読み込まれたデータは gltf というオブジェクトに入っている。

    model = gltf.scene; // 外側で宣言済み
    // model = gltf.scene; で、モデル本体（メッシュやグループ）を取り出す。

    scene.add(model); // シーンに追加

    // -----------------------------------------
    // 27個のキューブのメッシュを集める
    // -----------------------------------------
    // 【標準機能】traverse() でモデル内の全パーツを巡回する
    // 読み込んだ model の中に入っている全パーツを1つずつ取り出し、child という仮の名前をつけてチェック
    model.traverse((child) => {
      // 【標準機能】isMesh は Three.js が用意している判定用プロパティ
      // 【標準機能】メッシュであり、かつ名前が 'cube_' で始まるものだけを対象にする
      if (child.isMesh && child.name.startsWith('cube_')) {
        // child.isMesh：Three.js が各パーツに最初から付けている目印
        // 「カメラやライトではなく、3Dの立体形状（メッシュ）であるか？」を確認
        // child.name.startsWith('cube_')：JavaScript の標準機能
        // Blender で付けた名前（child.name）が 'cube_' で始まっているものだけを通し、
        // もし背景や台座などを混ぜても誤作動しないように

        // 【自作ロジック】名前（例: "cube_0_1_2"）を '_' で分割して数字を取り出す
        const parts = child.name.split('_'); // ['cube', '0', '1', '2']
        // split('_')：JavaScript の標準機能で、"cube_0_1_2" という1本の文字列を _ の位置で切り分け、4つの要素が入った配列に分解
        const gx = Number(parts[1]); // '0' を数値の 0 にする
        const gy = Number(parts[2]); // '1' を数値の 1 にする
        const gz = Number(parts[3]); // '2' を数値の 2 にする
        // Number(...)：切り分けた直後の '0' は「文字」なので、後から足し算・引き算（隣接判定）ができるように「数字の 0」に変換

        const id = `${gx}_${gy}_${gz}`; // "0_1_2"
        // ${gx}_${gy}_${gz}：ゲームで使う共通ID

        // 【標準機能】マテリアルを複製して個別化
        child.material = child.material.clone();
        // child.material.clone()：超重要な標準メソッド
        // Blender から読み込んだ直後は、27個のキューブが1つの同じマテリアル（色データ）を共有
        // clone() で複製して各自に専用の「塗り絵用紙」を持たせることで、1個ずつ別々の色に変えられるように

        // 【標準機能】メッシュに自分のIDをメモしておく
        child.userData.cubeId = id;
        // child.userData.cubeId = id：userData は、Three.js が「開発者が好きなメモを書き込んでいいよ」と
        // メッシュの中に最初から用意してくれている空のポケット
        // ここに自分のIDをメモしておくことで、後からマウスでクリックされたときに「私、"0_1_2" です！」とすぐに名乗れるようになる。
        // Three.jsのMesh自体はゲームデータを持たないため、userData.cubeId と mesh 参照で相互に紐付ける重要


        // 【自作データ】台帳に登録（オブジェクト連想配列に登録）
        cubeMap[id] = {
          id: id,
          grid: { x: gx, y: gy, z: gz },
          mesh: child,

          initialPosition: child.position.clone(),
          // initialPosition: child.position.clone()：最後の「タワー型に並べ替える演出」が終わったあと、
          // リセットボタンで元の 3×3×3 の形に戻せるように、最初の座標をコピー（clone()）して記憶

          initialColor: child.material.color.getHex(),
          // Three.js 標準メソッド Color.getHex() で現在の色を16進数の数値として取得
          // リセット時にキューブの色を元の色に戻す

          owner: null // null: 未占領, 'player1': プレイヤー1, 'player2': プレイヤー2
          // owner: null：最初は誰も陣地を取っていないので null（空っぽ）
          // クリックされたら 'player1' や 'player2' に書き換え
        };

        clickableMeshes.push(child);
      }

    });
    console.log(`${clickableMeshes.length}個のキューブ登録完了！`, cubeMap);



    // Firestore上のゲームデータに変更があった瞬間に自動実行され、3D画面やゲーム状態を最新に同期する処理
    onSnapshot(gameDocRef, (snapshot) => {
      // onSnapshot(gameDocRef, (snapshot) => { ... }) 【Firebase 標準】
      // 指定したドキュメント（自作変数 gameDocRef）をリアルタイム監視し、変更があるたびに中身の処理を実行するリスナー関数
      if (!snapshot.exists()) return;
      // snapshot.exists() 【Firebase 標準】ドキュメントがデータベース上に実際に存在するかを真偽値で返す（未作成時のエラー防止）
      const data = snapshot.data();
      // snapshot.data() 【Firebase 標準】ドキュメントの中身をJavaScriptのオブジェクト（自作変数 data）として取り出す

      // 27個のキューブの所有者と色の同期
      for (const cube of Object.values(cubeMap)) {
        // 自作連想配列 cubeMap から27個の管理オブジェクトを取り出し、for...of で1つずつ処理
        cube.owner = data.board[cube.id] ?? null;
        // Firestoreの board マップから該当IDの所有者（1 または 2）を取得
        // ??（Null合体演算子）により、未定義の場合は null を代入
        if (cube.owner !== null) {
          cube.mesh.material.color.setHex(PLAYER_COLORS[cube.owner]);
          // マテリアルの色を16進数カラーコードで書き換え
          // 所有者がいれば自作定数 PLAYER_COLORS の色、いなければ自作プロパティ initialColor（元の色）に
        } else {
          cube.mesh.material.color.setHex(cube.initialColor);
        }
      }

      // ターンとゲーム終了・リセット状態の同期
      currentPlayer = data.currentPlayer ?? 1;
      // Firestore側の現在の手番を、ローカルの自作変数 currentPlayer に反映
      console.log(currentPlayer);
      console.log(isGameOver);

      // 自分のターンか相手のターンかを表示
      updateTurnDisplay(); // ターンの表示判定の自作関数

      if (data.isGameOver && !isGameOver) {
        // ゲーム終了の瞬間（data.isGameOver && !isGameOver）
        // Firestore上では終了（true）になったが、手元の画面はまだ進行中（false）である「終了した直後の1回だけ」反応
        isGameOver = true;

        // ゲーム終了で 「自分のターンか相手のターンかを表示」 を消す
        $("#turn-display").html("");


        prepareTowerAnimation();
        // ローカルの isGameOver を true に更新し、自作関数 prepareTowerAnimation() を呼んでタワー演出を開始

        // リセットされた瞬間（!data.isGameOver && isGameOver）
        // 誰かがリセットボタンを押し、Firestore上では進行中（false）に戻ったが、
        // 手元の画面はまだ終了画面（true）のままである「リセット直後の1回だけ」反応
      } else if (!data.isGameOver && isGameOver) {
        for (const cube of Object.values(cubeMap)) {
          cube.targetPosition = null; // タワー演出で計算した移動先の目標座標を消す
          cube.mesh.position.copy(cube.initialPosition);
          // Three.js標準 タワー状に積み上がっていた3Dキューブを、最初の3×3×3の元の座標へ瞬時に戻す。

        }
        isGameOver = false;
        controls.enabled = true;  // ゲーム終了時にロックした操作を解除
        camera.position.set(3, -3, 6); // 初期設定と同じカメラ位置に戻す
        controls.target.set(0, 0, 0); // 注視点を原点に戻す
        controls.update();
        $('#result-overlay').stop(true, true).fadeOut();
      }

    });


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

  // まず外側（pointerup と距離チェック）で「クリックかどうか」を判定
  // 次に if (intersects.length > 0) で「キューブに当たったか」を判定
  // intersects.length > 0（リストの中身が1個以上ある）＝ 「光線がどれかのキューブに当たった
  // （＝キューブの上をクリックした）」 という意味
  // 「クリックが確定したあとで、かつ『キューブの上』をクリックしていたら」 という解釈
  if (intersects.length > 0) {

    if (isGameOver) return;
    // JavaScript の if (...) 文は、カッコの中身が true（はい / 真） のときだけ実行されるという仕組み
    // そのため、変数名自体を isGameOver（ゲームオーバーですか？） という英語の質問文のような名前にしておくと、
    // 以下のように英語そのままの感覚で読めるように
    // if (isGameOver) return;「もし、ゲームオーバーなら（true なら）、ここで処理を終了して戻る（return）」
    // このように is〇〇（〜の状態であるか？）という変数名をつけて、そのまま if (is〇〇) と書くのは、
    // JavaScript の実務でもよく使われる「読みやすいコードを書くための王道テクニック」

    // 【自作ロジック】クリック操作のガード処理：条件を満たさない場合はここで処理を強制終了（return）する
    if (myPlayer === null || currentPlayer !== myPlayer) return;
    // ・myPlayer === null：まだ「赤」か「青」の参加ボタンを押していない（未選択）
    // ・currentPlayer !== myPlayer：現在のターン（currentPlayer）が自分（myPlayer）の番ではない
    // JavaScript標準の「||（または）」を使うことで、どちらか片方でも当てはまればクリックを無効化できる

    console.log('クリックされたパーツ:', intersects[0].object.name);

    // child.userData.cubeId = id：userData からidデータを取得
    const clickedId = intersects[0].object.userData.cubeId;

    // 【自作関数】クリックされたキューブ自身と、面で接する隣接キューブ（最大7個）のデータを取得
    const targets = getTargetCubes(clickedId);

    // 取得した対象キューブを1つずつループして状態と見た目を更新
    for (const target of targets) {

      // 【自作データ更新】台帳側の所有者（owner）を現在のプレイヤー番号に書き換える
      target.owner = currentPlayer;

      // 【Three.js 標準機能】3Dメッシュのマテリアル色を現在のプレイヤーのテーマカラーに変更     
      // target.mesh.material.color.setHex(PLAYER_COLORS[currentPlayer]);
      // （色塗りは onSnapshot で受信したときに自分も相手も一斉に行うように統一）

    }
    // -------------------------------------------------
    // 【Firebase連携】最新の盤面・終了判定・次のターンをFirestoreへ送信する処理

    // 送る材料の準備：createBoardData()・checkGameOver()・nextPlayer で、送信する3つのデータを揃える
    const postData = createBoardData();
    // 【自作関数】の呼び出し「更新後の cubeMap から、Firestore送信用の軽量な盤面データ（{ ID: owner }）を作成する」
    const checkGameOverData = checkGameOver();
    // 【自作関数】の呼び出し「全27マスが埋まってゲームが終了したか（true / false）を判定する」

    // 【自作ロジック】1ターン分の色塗りが完了したので、次に操作するプレイヤーの番号（1なら2へ、2なら1へ）
    //  三項演算子（条件 ? A : B）は、「1 なら 2、そうでなければ 1 という値を生み出す式」
    const nextPlayer = currentPlayer === 1 ? 2 : 1;

    // 送信の実行（【Firebase標準】）：setDoc() を使って、揃えたデータをFirestoreへ書き込む。
    // 【Firebase標準関数】setDoc(gameDocRef, { ... })
    // setDoc( 第1引数（送信先の住所）, 第2引数（送信するデータ） )
    // 「指定したFirestoreの保存先（gameDocRef ＝ games/room1）に、最新の盤面・ターン・終了状態を上書き送信する」
    // ※ 補足「ここでは画面の色はまだ変えず、Firestoreからの受信（onSnapshot）を待って自分と相手の画面を同時に更新する」
    setDoc(gameDocRef, {
      currentPlayer: nextPlayer,  // 準備した変数
      isGameOver: checkGameOverData,  // 準備した変数
      board: postData,  // 準備した変数
    });
    // -----------------------------------------------------------

  }

});


// -------------------------------------------------------------
// 自作関数各種
// ・クリックされたキューブと、面で接する隣接キューブ（最大7個）のデータを取得する
// ・全27個のキューブがどちらかのプレイヤーに塗られたか（ゲーム終了か）を判定する
// ・ゲーム終了後、獲得したキューブを左右のタワー状に積み上げるための目標座標を計算
//      (ゲームの勝敗表示 UIの表示もここで)
// ・ページをリロードせずに、ゲームの状態・キューブ・カメラ・UIをすべて初期状態に戻す
// ・Firestore送信用の盤面データ（{ ID: owner } の形式）を作成する
// ・自分のターンを表示
// ---------------------------------------------------------------

/**
 * 【自作関数】クリックされたキューブと、面で接する隣接キューブ（最大7個）のデータを取得する
 * @param {string} clickedId - クリックされた中心キューブのID（例: "1_1_1"）
 * @returns {Array} 対象となる cubeMap データオブジェクトの配列
 */
function getTargetCubes(clickedId) {

  // 見つかったキューブデータを格納する配列
  const result = [];

  // 基準となる中心キューブの3Dグリッド座標（{x, y, z}）を台帳から取得
  const centerGrid = cubeMap[clickedId].grid;

  // 自分自身＋上下左右前後の計7方向の相対座標（ズレ）を定義
  // 「テーブル駆動（データ駆動）アプローチ」
  const coordinates = {
    self: { x: 0, y: 0, z: 0 },
    right: { x: 1, y: 0, z: 0 },
    left: { x: -1, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    down: { x: 0, y: -1, z: 0 },
    front: { x: 0, y: 0, z: 1 },
    back: { x: 0, y: 0, z: -1 },
  };
  // 3×3×3のルービックキューブのような空間において、ある箱（キューブ）の周りには最大26個の箱がある
  // （角で接するもの、辺で接するもの、面で接するもの）
  // その中で「面で接する」という条件を座標（x, y, z）で考えると、
  // 「3つの軸のうち、1つだけが +1 または -1 変化し、残り2つは 0 のまま」 というルールになる
  // x だけ動く（+1 / -1） → 右と左（2個）
  // y だけ動く（+1 / -1） → 上と下（2個）
  // z だけ動く（+1 / -1） → 手前と奥（2個）
  // どれも動かない（0, 0, 0） → クリックした自分自身（1個）


  // 【JS標準機能】Object.values() で7パターンのズレだけを順番に取り出してループ
  // Object.values()はオブジェクトから配列の部分だけ取り出せる
  for (const data of Object.values(coordinates)) {
    let nx = centerGrid.x + data.x;
    let ny = centerGrid.y + data.y;
    let nz = centerGrid.z + data.z;

    // 計算した座標から検索用の文字列ID（例: "1_2_1"）を組み立てる
    let targetId = `${nx}_${ny}_${nz}`;

    // 外周の端をクリックした際などの範囲外座標（undefined）を弾き、存在する場合のみ配列へ追加
    if (cubeMap[targetId]) {
      result.push(cubeMap[targetId]);
    }
  }
  // 集めた対象キューブの配列を呼び出し元へ返す
  return result;
}


/**
 * 【自作関数】全27個のキューブがどちらかのプレイヤーに塗られたか（ゲーム終了か）を判定する
 * @returns {boolean} 全マス埋まっていれば true、空きマス（null）が残っていれば false
 */
function checkGameOver() {
  // Object.values() でcubeMapの全27個分のデータを配列として取り出してループ
  for (const cube of Object.values(cubeMap)) {
    // 1つでも「まだ誰の陣地でもないマス（owner === null）」が残っていたら、その時点で未終了と判定
    if (cube.owner === null) {
      return false;
    }
  }
  // ループを最後まで抜けきった＝空きマスが1つもなかったため、ゲーム終了と判定
  return true;
}


/**
 * 【自作関数】ゲーム終了後、獲得したキューブを左右のタワー状に積み上げるための目標座標を計算
 */
function prepareTowerAnimation() {
  // 【自作ロジック】配置ルール用の定数（spacing: キューブ1個分の縦の間隔 / baseY: 一番下の段のY座標）
  const spacing = 1.1;
  const baseY = -2;

  // Object.values() と filter() を使い、全27個からプレイヤー1・プレイヤー2の陣地をそれぞれ抽出
  const p1Cubes = Object.values(cubeMap).filter(cube => cube.owner === 1);
  const p2Cubes = Object.values(cubeMap).filter(cube => cube.owner === 2);

  // forEach() の第2引数 index（0, 1, 2...）を使い、下から順に積み上がる座標をセット
  p1Cubes.forEach((cube, index) => {
    // 【Three.js 標準機能】プレイヤー1（赤）は左側（X = -3）に、段数に応じてY座標を高くして目標地点を保存
    cube.targetPosition = new THREE.Vector3(-3, baseY + index * spacing, 0);
  });

  p2Cubes.forEach((cube, index) => {
    // 【Three.js 標準機能】プレイヤー2（青）は右側（X = 3）に、段数に応じてY座標を高くして目標地点を保存
    cube.targetPosition = new THREE.Vector3(3, baseY + index * spacing, 0);
  });

  // ゲームの勝敗表示
  const winnerMessage = p1Cubes.length > p2Cubes.length ? "1st <br> WIN" : "2nd <br> WIN";
  // 三項演算子（条件 ? 真のとき : 偽のとき）
  $('#winner-text').html(winnerMessage);
  $('#score-text').text(`${p1Cubes.length} vs ${p2Cubes.length}`);
  $('#result-overlay').delay(1500).fadeIn(500);

  // ゲーム終了が確定した瞬間のアニメーション中にマウス操作を無効化
  controls.enabled = false;


  console.log('P1の数:', p1Cubes.length, 'P2の数:', p2Cubes.length);
  console.log('P1のキューブ一覧:', p1Cubes);
  console.table(p1Cubes.map(c => ({ id: c.id, y: c.targetPosition.y })));

}

$("#reset-btn").on("click", resetGame);
// 【自作関数】ボタンクリックで、ページをリロードせずに、ゲームの状態・キューブ・カメラ・UIをすべて初期状態に戻すを実行
// $("#reset-btn").on("click", resetGame);（() なし）
// クリックされた時に resetGame を実行するよう予約登録する（関数自体を渡す）
// resetGame();（() あり）
// この行を読み込んだ瞬間に resetGame を今すぐ実行する

// ↑で使ってる
// 「リセットボタンが押されたとき、自分の3D画面・カメラ・UIをすべて初期状態に戻し、
// さらに『ゲームを最初からやり直すよ！』という合図（初期データ）をFirebaseへ送信する関数」
// 【自作関数】ページをリロードせずに、ゲームの状態・キューブ・カメラ・UIをすべて初期状態に戻す
function resetGame() {
  for (const cube of Object.values(cubeMap)) {
    cube.owner = null;  // 所有権をリセット 誰の陣地でもない状態に戻す
    cube.targetPosition = null; // タワー演出で計算した移動先の目標座標を消す
    cube.mesh.position.copy(cube.initialPosition);
    // Three.js標準 タワー状に積み上がっていた3Dキューブを、最初の3×3×3の元の座標へ瞬時に戻す。
    cube.mesh.material.color.setHex(cube.initialColor); // 【Three.js標準】事前準備で覚えた元の色に戻す
  }
  isGameOver = false; // これを false に戻すことで、animate() 内のタワーアニメーションが即座に停止
  currentPlayer = 1;  // 先行のプレイヤー1に戻す
  controls.enabled = true;  // ゲーム終了時にロックした操作を解除
  camera.position.set(3, -3, 6); // 初期設定と同じカメラ位置に戻す
  controls.target.set(0, 0, 0); // 注視点を原点に戻す
  controls.update();  // 変更したカメラ位置・注視点を即座に計算・反映

  $('#result-overlay').stop(true, true).fadeOut();  // アニメーション予約を安全にキャンセルして非表示にする
  // 画面に表示されていた「赤の勝ち！」などの勝敗UIをフェードアウトして隠します。

  // 対戦相手の画面も一緒にリセットさせるためのコード
  const emptyBoard = createBoardData();
  // 前半のループで27個すべての cube.owner が null に戻っているので、
  // ここで createBoardData() を呼ぶと、「27マスすべてが null の空っぽの盤面データ」が作られる
  setDoc(gameDocRef, {
    // Firestoreの部屋データ（games/room1）に対して、以下の初期データを上書き送信
    currentPlayer: 1, // 次はプレイヤー1の番だよ
    isGameOver: false,  // ゲーム終了は解除されたよ
    board: emptyBoard,  // 盤面は全部空っぽに戻ったよ
  });
}



// 【自作関数】Firestore送信用の盤面データ（{ ID: owner } の形式）を作成する
function createBoardData() {
  // 空の連想配列（オブジェクト）を作成
  const board = {};
  // 【JavaScript標準】 Object.values(cubeMap) で、自作データ cubeMap の中に入っている27個分の
  // 「中身オブジェクトそのもの」を配列として取り出し、for...of で1個ずつ cube 変数に入れながら27回ループ
  for (const cube of Object.values(cubeMap)) {
    // cube の中には { id: "0_0_0", mesh: ..., owner: null, ... } という1マス分の全情報が入る
    board[cube.id] = cube.owner;
    // ここが一番のポイントで、ドット記法とブラケット記法を完璧に使い分け
    // 右辺 cube.owner（ドット記法）：cube の中にある owner という決まった名前の項目を取り出しています（1 / 2 / null のいずれか）
    // cube.id（ドット記法）：同じく cube の中にある id という決まった名前の項目を取り出しています（"0_0_0" などの文字列）
    // 左辺 board[cube.id] =（ブラケット記法）：取り出した cube.id の中身（"0_0_0" という変数として変化する値）を
    // 見出し名として使うため、ブラケット記法で board の中に新しい項目を追加
    // {   ↓結果下のようなオブジェクトになる
    // "0_0_0": 1,
    // "0_0_1": null,
    // "0_0_2": 2,
    // "0_1_0": null,
    // "0_1_1": 1,
    // ... 中略（合計27個分） ...
    // "2_2_2": null
    // }

  }
  return board;
}



// 【自作関数】自分のターンを表示
function updateTurnDisplay() {
  // まだプレイヤーを選んでいない時は何もしない
  if (myPlayer === null) return;

  if (currentPlayer == myPlayer && currentPlayer == 1) {
    // $("#turn-display").text("aaaaaaaaaaaaaaa");
    $("#turn-display").html('<img src="./img/turn_01.png" alt="" >');
  } else if (currentPlayer == myPlayer && currentPlayer == 2){
    $("#turn-display").html('<img src="./img/turn_02.png" alt="" style="margin-left: auto;">');
  }
  else {
    $("#turn-display").html(''); 
  }

}


// -------------------------------------------------------------
// 描画ループ 静止画ではなく、連続して画面を描画し続けるための仕組み
// ---------------------------------------------------------------

// 全27マスが埋まったあとのアニメーションのカメラ位置の設定
const cameraGoalPos = new THREE.Vector3(0, -2, 12);
// 全27マスが埋まったあとのアニメーションのカメラターゲット位置の設定
const cameraGoalTarget = new THREE.Vector3(0, 4, 0);


function animate() {    // 1フレーム（1コマ）分の描画を行う関数を定義

  requestAnimationFrame(animate);
  // ブラウザの画面更新タイミング（通常は1秒間に60回＝60fps）に合わせて、
  // animate 関数を何度も繰り返し呼び出す。これにより、パラパラ漫画のように滑らかなアニメーションやカメラ移動が可能に。


  // 【自作ロジック】ゲーム終了（全27マスが埋まった）後だけ、タワー型の並べ替えアニメーションを実行
  if (isGameOver) {
    // 【JS標準機能】Object.values() で台帳（cubeMap）の全27個のキューブデータを順番に取り出す
    for (const cube of Object.values(cubeMap)) {
      // 目標座標（targetPosition）が設定されているか安全確認
      if (cube.targetPosition) {
        // 【Three.js 標準機能】Vector3.lerp() を使い、毎フレーム目標地点へ3%（0.03）ずつなめらかに近づける
        cube.mesh.position.lerp(cube.targetPosition, 0.03);
      }
    }
    // 【Three.js 標準機能】Vector3.lerp() を使い、カメラを移動（数字が小さいほどゆっくり）
    camera.position.lerp(cameraGoalPos, 0.02);
    // 【Three.js 標準機能】Vector3.lerp() を使い、カメラターゲットを移動
    controls.target.lerp(cameraGoalTarget, 0.02);

    // 【OrbitControls 標準機能】変更したカメラ位置と注視点をもとに、カメラの向き（回転）を再計算して反映
    controls.update();
  }


  renderer.render(scene, camera);
  // 「この scene（舞台）を、この camera（視点）から見た映像として画面に描き出す」という命令。
  // GLBの読み込みは非同期で行われるため、読み込み完了後にモデルが画面に現れるのも、このループが回り続けているから
}

animate();
// 最初に1回だけこの関数を実行し、ループの歯車を回し始める



// -------------------------------------------------------------
// プレイヤーの選択
// ---------------------------------------------------------------

// プレイヤー番号の変数
let myPlayer = null;

// プレイヤー1のボタンを選択
$("#join-p1-btn").on("click", function () {
  myPlayer = 1;
  $("#my-role-display").html('<img src="./img/1p_down.png" alt="">');
  $("#role-select-overlay").fadeOut(500);

  updateTurnDisplay(); // ターンの表示判定
});

// プレイヤー2のボタンを選択
$("#join-p2-btn").on("click", function () {
  myPlayer = 2;
  $("#my-role-display").html('<img src="./img/2p_down.png" alt="" style="display: block; margin-left: auto;" >');
  $("#role-select-overlay").fadeOut(500);

  updateTurnDisplay(); // ターンの表示判定
});


