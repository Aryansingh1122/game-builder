/* GameBridge for Android (Capacitor + AdMob). Injected by the builder before the game loads.
   In a normal browser it does nothing, so the game's own test (mock) bridge is used there. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var CFG = window.__GB_CFG || {};
  var AdMob = C.Plugins.AdMob, App = C.Plugins.App;
  var TEST = !!CFG.testAds;
  var config = { adsEnabled: true, interstitialEvery: 3, interstitialMinGapSec: 90, firstInterstitialLevel: 3 };
  var ready = false, bannerOn = false, interReady = false, rewardReady = false;

  function fire(name, detail) { window.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); }
  function setAdH(h) { document.documentElement.style.setProperty('--ad-h', (h || 0) + 'px'); fire('gamebridge:banner', { height: h || 0 }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // remote admin panel (config.json on GitHub Pages)
  if (CFG.configUrl) {
    fetch(CFG.configUrl + (CFG.configUrl.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { for (var k in j) config[k] = j[k]; if (!config.adsEnabled) { try { AdMob.removeBanner(); } catch (e) {} setAdH(0); } })
      .catch(function () {});
  }

  function prepInter() {
    if (!CFG.interstitialId || !config.adsEnabled) return;
    AdMob.prepareInterstitial({ adId: CFG.interstitialId, isTesting: TEST }).then(function () { interReady = true; }).catch(function () { interReady = false; setTimeout(prepInter, 30000); });
  }
  function prepReward() {
    if (!CFG.rewardedId || !config.adsEnabled) return;
    AdMob.prepareRewardVideoAd({ adId: CFG.rewardedId, isTesting: TEST }).then(function () { rewardReady = true; }).catch(function () { rewardReady = false; setTimeout(prepReward, 30000); });
  }

  var init = (async function () {
    try {
      await AdMob.initialize({ initializeForTesting: TEST });
      try {
        var info = await AdMob.requestConsentInfo();
        if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
      } catch (e) {}
      AdMob.addListener('bannerAdSizeChanged', function (s) { if (bannerOn) setAdH(s && s.height ? s.height : 0); });
      ready = true; prepInter(); prepReward();
    } catch (e) { ready = false; }
  })();

  window.GameBridge = {
    isNative: true,
    config: config,
    showBanner: function () {
      init.then(function () {
        if (!ready || !config.adsEnabled || !CFG.bannerId) return;
        bannerOn = true;
        AdMob.showBanner({ adId: CFG.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: TEST }).catch(function () { bannerOn = false; setAdH(0); });
      });
    },
    hideBanner: function () { bannerOn = false; try { AdMob.hideBanner(); } catch (e) {} setAdH(0); },
    showInterstitial: function () {
      return init.then(function () {
        if (!ready || !config.adsEnabled || !interReady) return;
        interReady = false;
        return new Promise(function (resolve) {
          var subs = [], done = function () { subs.forEach(function (p) { p.then(function (h) { h.remove(); }); }); resolve(); prepInter(); };
          subs.push(AdMob.addListener('interstitialAdDismissed', done));
          subs.push(AdMob.addListener('interstitialAdFailedToShow', done));
          AdMob.showInterstitial().catch(done);
        });
      }).catch(function () {});
    },
    showRewarded: function () {
      return init.then(async function () {
        if (!ready || !config.adsEnabled) return false;
        if (!rewardReady) { prepReward(); for (var i = 0; i < 10 && !rewardReady; i++) await wait(500); if (!rewardReady) return false; }
        rewardReady = false;
        return new Promise(function (resolve) {
          var earned = false, subs = [], finish = function () { subs.forEach(function (p) { p.then(function (h) { h.remove(); }); }); resolve(earned); prepReward(); };
          subs.push(AdMob.addListener('onRewardedVideoAdReward', function () { earned = true; }));
          subs.push(AdMob.addListener('onRewardedVideoAdDismissed', finish));
          subs.push(AdMob.addListener('onRewardedVideoAdFailedToShow', finish));
          AdMob.showRewardVideoAd().then(function () { earned = true; }).catch(finish);
        });
      }).catch(function () { return false; });
    },
    exitApp: function () { try { App.exitApp(); } catch (e) {} }
  };

  if (App) {
    App.addListener('backButton', function () { fire('gamebridge:back'); });
    App.addListener('pause', function () { fire('gamebridge:pause'); });
    App.addListener('resume', function () { fire('gamebridge:resume'); });
  }
})();
