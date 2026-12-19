import React, { useEffect, useState, useSyncExternalStore } from "react";
import Snackbar from "@mui/material/Snackbar";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import IosShareIcon from "@mui/icons-material/IosShare";
import AddBoxOutlinedIcon from "@mui/icons-material/AddBoxOutlined";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import SystemUpdateIcon from "@mui/icons-material/SystemUpdate";
import {
  applyUpdate,
  getPwaState,
  isIos,
  isStandalone,
  promptInstall,
  subscribePwa,
} from "pwa";

const BRAND = "#003146";
const DISMISS_KEY = "homix:pwa-install-dismissed-at";
const DISMISS_DAYS = 14;

const wasDismissedRecently = () => {
  const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
  return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
};

const isMobileDevice = () => window.matchMedia("(pointer: coarse)").matches;

const cardSx = {
  display: "flex",
  alignItems: "flex-start",
  gap: 1.5,
  p: 2,
  width: "100%",
  maxWidth: 440,
  borderRadius: 3,
  bgcolor: BRAND,
  color: "#fff",
  boxShadow: 6,
};

/**
 * Mobile install banner (Android: native install dialog, iOS: Add to Home Screen
 * instructions) and a "new version available" bar for the installed app.
 */
export default function PwaPrompts() {
  const { updateReady, installEvent } = useSyncExternalStore(subscribePwa, getPwaState);
  const [standalone, setStandalone] = useState(isStandalone);
  const [dismissed, setDismissed] = useState(wasDismissedRecently);

  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const onChange = () => setStandalone(isStandalone());
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const dismissInstall = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDismissed(true);
  };

  const canOfferInstall = !standalone && !dismissed && isMobileDevice();
  const showAndroidInstall = canOfferInstall && !!installEvent;
  const showIosInstall = canOfferInstall && !installEvent && isIos();

  const bottomOffset = { bottom: "calc(16px + env(safe-area-inset-bottom))" };

  if (updateReady) {
    return (
      <Snackbar open anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={bottomOffset}>
        <Paper dir="rtl" sx={{ ...cardSx, alignItems: "center" }}>
          <SystemUpdateIcon />
          <Typography variant="body2" sx={{ flex: 1, color: "inherit", fontWeight: 600 }}>
            يتوفر إصدار جديد من التطبيق
          </Typography>
          <Button
            variant="contained"
            size="small"
            onClick={applyUpdate}
            sx={{ bgcolor: "#fff", color: BRAND, "&:hover": { bgcolor: "#e8eef2" } }}
          >
            تحديث
          </Button>
        </Paper>
      </Snackbar>
    );
  }

  if (!showAndroidInstall && !showIosInstall) return null;

  return (
    <Snackbar open anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={bottomOffset}>
      <Paper dir="rtl" sx={cardSx}>
        <Box
          component="img"
          src={`${process.env.PUBLIC_URL}/icons/icon-192.png`}
          alt=""
          sx={{ width: 44, height: 44, borderRadius: 2, flexShrink: 0, border: "1px solid #ffffff33" }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ color: "inherit", fontWeight: 700 }}>
            ثبّت تطبيق Homix على هاتفك
          </Typography>

          {showAndroidInstall ? (
            <>
              <Typography variant="caption" component="p" sx={{ color: "#ffffffcc", mt: 0.5 }}>
                افتحه مباشرة من الشاشة الرئيسية بدون متجر التطبيقات.
              </Typography>
              <Button
                variant="contained"
                size="small"
                startIcon={<InstallMobileIcon />}
                onClick={() => promptInstall()}
                sx={{ mt: 1.25, bgcolor: "#fff", color: BRAND, "&:hover": { bgcolor: "#e8eef2" } }}
              >
                تثبيت التطبيق
              </Button>
            </>
          ) : (
            <Typography
              variant="caption"
              component="p"
              sx={{ color: "#ffffffcc", mt: 0.5, lineHeight: 1.9 }}
            >
              اضغط على زر المشاركة{" "}
              <IosShareIcon sx={{ fontSize: 16, verticalAlign: "text-bottom", color: "#fff" }} /> ثم
              اختر «إضافة إلى الشاشة الرئيسية»{" "}
              <AddBoxOutlinedIcon sx={{ fontSize: 16, verticalAlign: "text-bottom", color: "#fff" }} />
            </Typography>
          )}
        </Box>
        <IconButton
          size="small"
          aria-label="إغلاق"
          onClick={dismissInstall}
          sx={{ color: "#ffffffcc", mt: -0.5 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Paper>
    </Snackbar>
  );
}
