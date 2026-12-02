import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { features, rooms as fallbackRooms } from "./data";
import {
  ApiError,
  apiFetch,
  getAuthToken,
  getTodayVnDate,
  setAuthToken,
} from "./api/client";
import type { Booking, MyBooking, Room, User } from "./types";
import { AuthModal } from "./components/AuthModal";
import { BookingModal } from "./components/BookingModal";
import { ScheduleView } from "./components/ScheduleView";
import { MyBookingsView } from "./components/MyBookingsView";
import "./App.css";

gsap.registerPlugin(ScrollTrigger);

type View = "overview" | "schedule" | "my-bookings";

const IMAGES = {
  hero: "https://lh3.googleusercontent.com/aida-public/AB6AXuAOLWpCFHlZLUoxLjS0zyOxuOeXZxPej026bb4IA6PcAOryU6m2H4kJjM-aT9_KoznVlDY0L3E4Uu9fyXBfC6pQkO6T2i7f4HjA_03j0PxdSIrfqIPDizlJXoi1sl5j8U8DpTZ7c6TMi9Q0wk39D78P-RQtWdCA2CsfKipu1vSD8jttmHfNFh1N3wqG5Vm47tpu0Iaz9kcSH10igi9l0ke6CSgZTBLjy7nLAb0TRNrrXJI_aPFwkSUWIRVejpsnazw",
  roomA:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBNYg1_Rv_fvEEGvBaBj3V1-thJ1UPgoNN9EgYaH4UTI3pJiDNb-yRaRrazj5XA3e6mvsDydKpT7YHX1Lt08sNTsMGelGC2d1l7iKdmHcWB6XkjpAqn3AFF7gXvJMcgK9tJ9XVWvJkPxpM_puj90j6pXQC76Ks07UbNw4dc3NsHwe5oFKMKklrEyR-iWh51nAzCpjuH_8U2Qc-bMk-D8D8bQKqvZmmZWtr-dbWTIna1DxC4v9FZEGuf_6I9scfUYDo",
  roomC:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBCz79fMT4crxP8MwUSQCQrbvD3gkR5zXRedHWDmo9GOzQlA40kNjxX908a2VLuDKeb4R8qaLH3avTBqNERk3thETibZ2r1LaIJ0-88y6repB6HBtgiRtBhOxH8leyu4X5uCEuXQZyOgZcixLOi3oL5261SKlEKytecNUslG8NcY98wwnuvdlPvSLgYJteMqqhaRCQ9dB_5umWTyKE0LbS-vpxX5nE-fDSv04wZjAgXbubBsfZU_b2me7tcf_Uir1A",
};

const FEATURED_CARDS = [
  {
    id: "a",
    badge: "Tầng 2 · 6 chỗ",
    title: "Phòng A",
    subtitle: "Học nhóm & thảo luận",
    location: "Khu A, Tầng 2",
    image: IMAGES.roomA,
  },
  {
    id: "b",
    badge: "Tầng 2 · 10 chỗ",
    title: "Phòng B",
    subtitle: "Họp dự án nhóm lớn",
    location: "Khu Thư viện, Tầng 2",
    image: IMAGES.hero,
  },
  {
    id: "c",
    badge: "Tầng 3 · 4 chỗ",
    title: "Phòng C",
    subtitle: "Không gian yên tĩnh",
    location: "Khu Yên tĩnh, Tầng 3",
    image: IMAGES.roomC,
  },
  {
    id: "all",
    badge: "07:00 – 21:00",
    title: "Xem lịch hôm nay",
    subtitle: "Đặt theo bước 30 phút",
    location: "Tất cả phòng học",
    image: IMAGES.roomA,
  },
];

function Icon({
  name,
  size = 20,
}: {
  name:
    | "search"
    | "arrow"
    | "compass"
    | "calendar"
    | "shield"
    | "room"
    | "grid"
    | "clock"
    | "pin"
    | "chevron-left"
    | "chevron-right"
    | "route"
    | "bookmark"
    | "user-check";
  size?: number;
}) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "arrow":
      return (
        <svg {...props}>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );
    case "compass":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="17" rx="3" />
          <path d="M8 2v4M16 2v4M3 10h18" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 3 4 6v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6l-8-3Z" />
          <path d="m9.5 12 1.8 1.8 3.7-3.8" />
        </svg>
      );
    case "room":
      return (
        <svg {...props}>
          <path d="M4 20V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15" />
          <path d="M16 11h2a2 2 0 0 1 2 2v7" />
          <path d="M2 20h20" />
          <path d="M11 11h.01" />
        </svg>
      );
    case "grid":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "pin":
      return (
        <svg {...props}>
          <path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10Z" />
          <circle cx="12" cy="11" r="2" />
        </svg>
      );
    case "chevron-left":
      return (
        <svg {...props}>
          <path d="m15 18-6-6 6-6" />
        </svg>
      );
    case "chevron-right":
      return (
        <svg {...props}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      );
    case "route":
      return (
        <svg {...props}>
          <circle cx="6" cy="18" r="2.5" />
          <circle cx="18" cy="6" r="2.5" />
          <path d="M8.5 18H14a3 3 0 0 0 0-6H10a3 3 0 0 1 0-6h5.5" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...props}>
          <path d="M6 4h12v17l-6-4-6 4V4Z" />
        </svg>
      );
    case "user-check":
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M3 19a6 6 0 0 1 12 0" />
          <path d="m16 11 2 2 4-4" />
        </svg>
      );
  }
}

function App() {
  const [view, setView] = useState<View>("overview");
  const [rooms, setRooms] = useState<Room[]>(fallbackRooms);
  const [selectedRoom, setSelectedRoom] = useState("all");
  const [selectedDate, setSelectedDate] = useState(getTodayVnDate);
  const [searchQuery, setSearchQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [activeCardOffset, setActiveCardOffset] = useState(0);

  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingRoomDefault, setBookingRoomDefault] = useState("a");
  const [pendingBookAfterAuth, setPendingBookAfterAuth] = useState(false);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState("");

  const [myBookings, setMyBookings] = useState<MyBooking[]>([]);
  const [myLoading, setMyLoading] = useState(false);
  const [myError, setMyError] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);

  const loadRoomsAndSession = useCallback(async () => {
    try {
      const roomsRes = await apiFetch<{ rooms: Room[] }>("/api/rooms");
      if (roomsRes.rooms.length > 0) {
        setRooms(roomsRes.rooms);
      }
    } catch {
      // Keep fallback room list if API is offline
    }

    if (getAuthToken()) {
      try {
        const meRes = await apiFetch<{ user: User }>("/api/auth/me");
        setUser(meRes.user);
      } catch {
        setAuthToken(null);
        setUser(null);
      }
    }
  }, []);

  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true);
    setScheduleError("");
    try {
      const params = new URLSearchParams({
        date: selectedDate,
        roomId: selectedRoom,
      });
      const res = await apiFetch<{ bookings: Booking[] }>(`/api/bookings?${params.toString()}`);
      setBookings(res.bookings);
    } catch (err) {
      setScheduleError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải lịch phòng từ máy chủ.",
      );
    } finally {
      setScheduleLoading(false);
    }
  }, [selectedDate, selectedRoom]);

  const loadMyBookings = useCallback(async () => {
    if (!user) {
      setMyBookings([]);
      return;
    }
    setMyLoading(true);
    setMyError("");
    try {
      const res = await apiFetch<{ bookings: MyBooking[] }>("/api/my-bookings");
      setMyBookings(res.bookings);
    } catch (err) {
      setMyError(
        err instanceof ApiError
          ? err.message
          : "Không thể tải lịch của bạn.",
      );
    } finally {
      setMyLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadRoomsAndSession();
  }, [loadRoomsAndSession]);

  useEffect(() => {
    if (view === "schedule") {
      void loadSchedule();
    } else if (view === "my-bookings") {
      void loadMyBookings();
    }
  }, [view, loadSchedule, loadMyBookings]);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (view === "overview") {
          const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
          heroTl
            .from(".js-hero-bg", { scale: 1.08, duration: 1.2 })
            .from(
              ".js-hero-item",
              { y: 28, opacity: 0, duration: 0.75, stagger: 0.1 },
              "-=0.9",
            );
        }

        gsap.utils.toArray<HTMLElement>(".js-reveal").forEach((el) => {
          gsap.from(el, {
            y: 34,
            opacity: 0,
            duration: 0.75,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>(".js-stagger-group").forEach((group) => {
          const items = group.querySelectorAll(".js-stagger-item");
          if (!items.length) return;
          gsap.from(items, {
            y: 38,
            opacity: 0,
            scale: 0.97,
            duration: 0.7,
            stagger: 0.12,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: group,
              start: "top 84%",
              once: true,
            },
          });
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, [view]);

  function navigateTo(nextView: View, roomFilter = "all") {
    setView(nextView);
    if (nextView === "schedule") {
      setSelectedRoom(roomFilter);
    }
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function scrollToSection(id: string) {
    if (view !== "overview") {
      setView("overview");
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }

  function handleRequestBook(roomId: string) {
    const targetRoom = roomId === "all" ? (rooms[0]?.id ?? "a") : roomId;
    setBookingRoomDefault(targetRoom);
    if (!user) {
      setPendingBookAfterAuth(true);
      setAuthModalOpen(true);
      return;
    }
    setBookingModalOpen(true);
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setMyBookings([]);
    setNotice("Bạn đã đăng xuất.");
    if (view === "schedule") {
      void loadSchedule();
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleFeatured = FEATURED_CARDS.filter(
    (card) =>
      !normalizedQuery ||
      card.title.toLowerCase().includes(normalizedQuery) ||
      card.subtitle.toLowerCase().includes(normalizedQuery) ||
      card.location.toLowerCase().includes(normalizedQuery) ||
      card.badge.toLowerCase().includes(normalizedQuery),
  );

  const orderedFeatured =
    visibleFeatured.length > 1 && activeCardOffset > 0
      ? [
          ...visibleFeatured.slice(activeCardOffset % visibleFeatured.length),
          ...visibleFeatured.slice(0, activeCardOffset % visibleFeatured.length),
        ]
      : visibleFeatured;

  return (
    <div className="rb-page" ref={rootRef}>
      <header className="rb-header">
        <div className="rb-container rb-header-inner">
          <div className="rb-header-left">
            <button
              type="button"
              className="rb-logo"
              onClick={() => navigateTo("overview")}
            >
              RoomBook<span>.</span>
            </button>
            <nav className="rb-nav" aria-label="Điều hướng chính">
              <button
                type="button"
                className={`rb-nav-link ${view === "overview" ? "active" : ""}`}
                onClick={() => navigateTo("overview")}
              >
                Tổng quan
              </button>
              <button
                type="button"
                className="rb-nav-link"
                onClick={() => scrollToSection("rooms-showcase")}
              >
                Phòng học
              </button>
              <button
                type="button"
                className={`rb-nav-link ${view === "schedule" ? "active" : ""}`}
                onClick={() => navigateTo("schedule")}
              >
                Lịch phòng
              </button>
              <button
                type="button"
                className={`rb-nav-link ${view === "my-bookings" ? "active" : ""}`}
                onClick={() => navigateTo("my-bookings")}
              >
                Lịch của tôi
              </button>
            </nav>
          </div>

          <div className="rb-header-right">
            <label className="rb-search" aria-label="Tìm kiếm phòng học">
              <Icon name="search" size={16} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (view !== "overview") setView("overview");
                }}
                placeholder="Tìm phòng học, tầng, sức chứa..."
              />
            </label>
            <button
              type="button"
              className="rb-btn rb-btn-navy"
              onClick={() => {
                if (view !== "schedule") {
                  navigateTo("schedule");
                }
                handleRequestBook(selectedRoom);
              }}
            >
              Đặt phòng ngay
            </button>
            {user ? (
              <div className="rb-user-menu">
                <button
                  type="button"
                  className="rb-chip active"
                  title={user.email}
                  onClick={() => navigateTo("my-bookings")}
                >
                  {user.displayName}
                </button>
                <button
                  type="button"
                  className="rb-chip"
                  onClick={handleLogout}
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="rb-chip"
                onClick={() => setAuthModalOpen(true)}
              >
                Đăng nhập
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="rb-main">
        <div className="rb-container">
          {view === "overview" && (
            <div className="rb-stack">
              {/* 1. Hero Section */}
              <section className="rb-hero">
                <div
                  className="rb-hero-bg js-hero-bg"
                  style={{ backgroundImage: `url(${IMAGES.hero})` }}
                />
                <div className="rb-hero-overlay" />
                <div className="rb-hero-content">
                  <div className="rb-hero-pill js-hero-item">
                    <span className="rb-hero-dot" />
                    <span>Campus Edition · 07:00 – 21:00</span>
                  </div>
                  <div className="rb-hero-title-row js-hero-item">
                    <h1 className="rb-hero-title">ROOMBOOK</h1>
                    <span className="rb-hero-badge">Khuôn viên số</span>
                  </div>
                  <p className="rb-hero-sub js-hero-item">
                    Đúng phòng. Đúng giờ. Sẵn sàng cộng tác. RoomBook giúp sinh
                    viên tìm phòng, xem lịch và đặt không gian cho buổi học nhóm
                    tiếp theo.
                  </p>
                  <div className="rb-hero-actions js-hero-item">
                    <button
                      type="button"
                      className="rb-btn rb-btn-white"
                      onClick={() => navigateTo("schedule")}
                    >
                      <span>Đặt phòng ngay</span>
                      <Icon name="arrow" size={16} />
                    </button>
                    <button
                      type="button"
                      className="rb-btn rb-btn-glass"
                      onClick={() => scrollToSection("rooms-showcase")}
                    >
                      Khám phá phòng học
                    </button>
                  </div>
                </div>
              </section>

              {/* 2. Value Proposition & Stacked Feature Cards */}
              <section className="rb-split">
                <div className="js-reveal">
                  <div className="rb-eyebrow">
                    <span className="rb-eyebrow-line" />
                    <span>Tiện ích tối ưu</span>
                  </div>
                  <h2 className="rb-h2">
                    Tại sao sinh viên chọn RoomBook cho mỗi buổi học nhóm
                  </h2>
                  <p className="rb-lead">
                    Từ không gian yên tĩnh đến phòng thảo luận nhóm, RoomBook
                    giúp tìm phòng theo nhu cầu, kiểm tra lịch trống và ngăn
                    trùng giờ chính xác đến từng khung 30 phút.
                  </p>
                  <div className="rb-icon-pills" aria-hidden="true">
                    <span className="rb-icon-circle">
                      <Icon name="compass" size={18} />
                    </span>
                    <span className="rb-icon-circle">
                      <Icon name="calendar" size={18} />
                    </span>
                    <span className="rb-icon-circle">
                      <Icon name="shield" size={18} />
                    </span>
                  </div>
                  <div className="rb-stats">
                    <div>
                      <span className="rb-stat-icon">
                        <Icon name="room" size={16} />
                      </span>
                      <div className="rb-stat-val">{rooms.length} Phòng</div>
                      <div className="rb-stat-label">Tầng 2 &amp; Tầng 3</div>
                    </div>
                    <div>
                      <span className="rb-stat-icon">
                        <Icon name="grid" size={16} />
                      </span>
                      <div className="rb-stat-val">30 phút</div>
                      <div className="rb-stat-label">Bước đặt linh hoạt</div>
                    </div>
                    <div>
                      <span className="rb-stat-icon">
                        <Icon name="clock" size={16} />
                      </span>
                      <div className="rb-stat-val">07–21h</div>
                      <div className="rb-stat-label">Giờ hoạt động</div>
                    </div>
                  </div>
                </div>

                <div className="rb-feature-stack js-stagger-group">
                  {features.slice(0, 3).map((item, idx) => (
                    <article
                      key={item.title}
                      className="rb-slate-card js-stagger-item"
                    >
                      <div className="rb-slate-icon-box">
                        <Icon
                          name={
                            idx === 0
                              ? "search"
                              : idx === 1
                                ? "calendar"
                                : "clock"
                          }
                          size={24}
                        />
                      </div>
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* 3. Featured Rooms Showcase */}
              <section id="rooms-showcase" className="rb-showcase js-reveal">
                <div className="rb-showcase-head">
                  <div>
                    <div className="rb-eyebrow">
                      <span>Không gian học tập</span>
                    </div>
                    <h2 className="rb-h2" style={{ marginBottom: 0 }}>
                      Không gian học nổi bật
                    </h2>
                  </div>
                  <p>
                    Từ phòng cá nhân yên tĩnh đến phòng họp nhóm lớn, chọn nơi
                    phù hợp nhất cho nhu cầu trao đổi chuyên đề của bạn.
                  </p>
                </div>

                <div className="rb-room-grid js-stagger-group">
                  {orderedFeatured.length > 0 ? (
                    orderedFeatured.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        className="rb-room-card js-stagger-item"
                        onClick={() => navigateTo("schedule", card.id)}
                      >
                        <div
                          className="rb-room-card-bg"
                          style={{ backgroundImage: `url(${card.image})` }}
                        />
                        <div className="rb-room-card-grad" />
                        <div className="rb-room-card-top">
                          <span className="rb-room-pill">{card.badge}</span>
                        </div>
                        <div className="rb-room-card-bottom">
                          <h3>{card.title}</h3>
                          <p>{card.subtitle}</p>
                          <span className="rb-room-loc">
                            <Icon name="pin" size={14} />
                            <span>{card.location}</span>
                          </span>
                        </div>
                      </button>
                    ))
                  ) : (
                    <p style={{ gridColumn: "1 / -1", color: "var(--slate)" }}>
                      Không tìm thấy phòng phù hợp với từ khóa "{searchQuery}".
                    </p>
                  )}
                </div>

                <div className="rb-showcase-foot">
                  <button
                    type="button"
                    className="rb-btn rb-btn-navy"
                    onClick={() => navigateTo("schedule")}
                  >
                    Xem lịch phòng
                  </button>
                  <div className="rb-arrow-group">
                    <button
                      type="button"
                      className="rb-circle-arrow"
                      aria-label="Xoay thẻ phòng sang trái"
                      onClick={() =>
                        setActiveCardOffset((prev) =>
                          prev === 0 ? FEATURED_CARDS.length - 1 : prev - 1,
                        )
                      }
                    >
                      <Icon name="chevron-left" size={18} />
                    </button>
                    <button
                      type="button"
                      className="rb-circle-arrow"
                      aria-label="Xoay thẻ phòng sang phải"
                      onClick={() =>
                        setActiveCardOffset(
                          (prev) => (prev + 1) % FEATURED_CARDS.length,
                        )
                      }
                    >
                      <Icon name="chevron-right" size={18} />
                    </button>
                  </div>
                </div>
              </section>

              {/* 4. Capabilities Bento */}
              <section
                id="bento-features"
                className="rb-bento js-stagger-group"
              >
                <div className="rb-bento-slate js-stagger-item">
                  <div>
                    <span className="rb-bento-icon-soft">
                      <Icon name="route" size={20} />
                    </span>
                    <h3>Đặt phòng &amp; Quản lý lịch</h3>
                    <p>
                      Kiểm tra lịch trống theo ngày, đặt phòng theo bước 30 phút,
                      chống trùng tự động và quản lý lịch cá nhân linh hoạt.
                    </p>
                  </div>
                  <div style={{ paddingTop: 24 }}>
                    <button
                      type="button"
                      className="rb-btn rb-btn-navy"
                      onClick={() => navigateTo("my-bookings")}
                    >
                      Xem lịch của tôi
                    </button>
                  </div>
                </div>

                <article className="rb-bento-photo js-stagger-item">
                  <div
                    className="rb-bento-photo-bg"
                    style={{ backgroundImage: `url(${IMAGES.roomA})` }}
                  />
                  <div className="rb-bento-photo-grad" />
                  <span className="rb-bento-badge">
                    <Icon name="clock" size={20} />
                  </span>
                  <div className="rb-bento-photo-text">
                    <h4>{features[2].title}</h4>
                    <p>{features[2].description}</p>
                  </div>
                </article>

                <article className="rb-bento-photo js-stagger-item">
                  <div
                    className="rb-bento-photo-bg"
                    style={{ backgroundImage: `url(${IMAGES.roomC})` }}
                  />
                  <div className="rb-bento-photo-grad" />
                  <span className="rb-bento-badge">
                    <Icon name="bookmark" size={20} />
                  </span>
                  <div className="rb-bento-photo-text">
                    <h4>Quản lý &amp; Lưu lịch</h4>
                    <p>
                      Xem lại các lịch đã đặt, hủy khi kế hoạch thay đổi với
                      dữ liệu được bảo vệ trên PostgreSQL.
                    </p>
                  </div>
                </article>
              </section>

              {/* 5. 3-Step Booking */}
              <section className="rb-steps-section js-reveal">
                <div className="rb-eyebrow" style={{ justifyContent: "center" }}>
                  <span>Quy trình đơn giản</span>
                </div>
                <h2 className="rb-h2">Đặt phòng dễ dàng chỉ với 3 bước.</h2>

                <div className="rb-steps-grid js-stagger-group">
                  <div className="rb-step-item js-stagger-item">
                    <span className="rb-step-circle">
                      <Icon name="search" size={26} />
                    </span>
                    <h3>1. Tìm không gian</h3>
                    <p>Xem phòng theo nhu cầu, sức chứa và vị trí tầng học.</p>
                  </div>
                  <div className="rb-step-item js-stagger-item">
                    <span className="rb-step-circle">
                      <Icon name="calendar" size={26} />
                    </span>
                    <h3>2. Chọn thời gian</h3>
                    <p>Kiểm tra lịch trống trước khi đặt để tránh chồng chéo.</p>
                  </div>
                  <div className="rb-step-item js-stagger-item">
                    <span className="rb-step-circle">
                      <Icon name="user-check" size={26} />
                    </span>
                    <h3>3. Quản lý lịch hẹn</h3>
                    <p>Xem và hủy lịch của mình linh hoạt khi cần thiết.</p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {view === "schedule" && (
            <ScheduleView
              rooms={rooms}
              selectedRoom={selectedRoom}
              onSelectRoom={setSelectedRoom}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              bookings={bookings}
              loading={scheduleLoading}
              error={scheduleError}
              notice={notice}
              onDismissNotice={() => setNotice("")}
              onRequestBook={handleRequestBook}
            />
          )}

          {view === "my-bookings" && (
            <MyBookingsView
              user={user}
              bookings={myBookings}
              loading={myLoading}
              error={myError}
              onOpenAuth={() => setAuthModalOpen(true)}
              onGoSchedule={() => navigateTo("schedule")}
              onCancelled={() => {
                void loadMyBookings();
                void loadSchedule();
              }}
            />
          )}
        </div>
      </main>

      <footer className="rb-footer">
        <div className="rb-container">
          <div className="rb-footer-grid">
            <div>
              <div className="rb-logo" style={{ marginBottom: 10 }}>
                RoomBook<span>.</span>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--slate-muted)" }}>
                Không gian tốt, ý tưởng hay. Nền tảng tra cứu và đặt phòng học
                nhóm cho sinh viên.
              </p>
            </div>
            <div>
              <h4>Phòng học</h4>
              <ul>
                {rooms.map((r) => (
                  <li key={r.id}>
                    {r.name} · {r.capacity} chỗ · {r.location}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Điều hướng</h4>
              <ul>
                <li>
                  <button
                    type="button"
                    className="rb-nav-link"
                    onClick={() => navigateTo("overview")}
                  >
                    Tổng quan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="rb-nav-link"
                    onClick={() => navigateTo("schedule")}
                  >
                    Lịch phòng
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="rb-nav-link"
                    onClick={() => navigateTo("my-bookings")}
                  >
                    Lịch của tôi
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4>Quy định MVP</h4>
              <ul>
                <li>Giờ mở cửa: 07:00 – 21:00</li>
                <li>Bước đặt: 30 phút (tối đa 4h)</li>
                <li>Chỉ chủ lịch được hủy</li>
              </ul>
            </div>
          </div>
          <div className="rb-footer-bottom">
            <span>© 2026 RoomBook.</span>
            <span>React + Node.js API + PostgreSQL (Supabase)</span>
          </div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingBookAfterAuth(false);
        }}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setNotice(`Xin chào ${loggedInUser.displayName}!`);
          if (pendingBookAfterAuth) {
            setPendingBookAfterAuth(false);
            setBookingModalOpen(true);
          }
          if (view === "schedule") void loadSchedule();
          if (view === "my-bookings") void loadMyBookings();
        }}
      />

      <BookingModal
        key={`${bookingModalOpen}-${bookingRoomDefault}-${selectedDate}`}
        open={bookingModalOpen}
        rooms={rooms}
        defaultRoomId={bookingRoomDefault}
        defaultDate={selectedDate}
        onClose={() => setBookingModalOpen(false)}
        onCreated={(created) => {
          setNotice(`Đã đặt ${created.title} thành công!`);
          const bookedDate = created.startAt.slice(0, 10);
          if (bookedDate !== selectedDate) {
            setSelectedDate(bookedDate);
          } else {
            void loadSchedule();
          }
        }}
      />
    </div>
  );
}

export default App;
