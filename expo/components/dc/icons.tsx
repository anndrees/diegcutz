// The website's icons (Lucide), imported one by one so the app carries only these.
import House from "lucide-react-native/icons/house";
import Gift from "lucide-react-native/icons/gift";
import CalendarPlus from "lucide-react-native/icons/calendar-plus";
import Crown from "lucide-react-native/icons/crown";
import UserRound from "lucide-react-native/icons/user-round";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import Scissors from "lucide-react-native/icons/scissors";
import MapPin from "lucide-react-native/icons/map-pin";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import X from "lucide-react-native/icons/x";
import Star from "lucide-react-native/icons/star";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import Sun from "lucide-react-native/icons/sun";
import Sunset from "lucide-react-native/icons/sunset";
import Moon from "lucide-react-native/icons/moon";
import Check from "lucide-react-native/icons/check";
import CircleCheck from "lucide-react-native/icons/circle-check";
import Ticket from "lucide-react-native/icons/ticket";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import LogIn from "lucide-react-native/icons/log-in";
import LogOut from "lucide-react-native/icons/log-out";
import Music from "lucide-react-native/icons/music";
import Sparkles from "lucide-react-native/icons/sparkles";
import Trophy from "lucide-react-native/icons/trophy";
import Users from "lucide-react-native/icons/users";
import Clock from "lucide-react-native/icons/clock";
import Calendar from "lucide-react-native/icons/calendar";
import Trash2 from "lucide-react-native/icons/trash-2";
import MessageCircle from "lucide-react-native/icons/message-circle";
import Info from "lucide-react-native/icons/info";
import Pencil from "lucide-react-native/icons/pencil";
import AtSign from "lucide-react-native/icons/at-sign";
import Lock from "lucide-react-native/icons/lock";
import Shield from "lucide-react-native/icons/shield";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import Send from "lucide-react-native/icons/send";
import Bell from "lucide-react-native/icons/bell";
import QrCode from "lucide-react-native/icons/qr-code";
import Search from "lucide-react-native/icons/search";
import Phone from "lucide-react-native/icons/phone";
import Package from "lucide-react-native/icons/package";
import Award from "lucide-react-native/icons/award";
import Medal from "lucide-react-native/icons/medal";
import Heart from "lucide-react-native/icons/heart";
import Gem from "lucide-react-native/icons/gem";
import Baby from "lucide-react-native/icons/baby";
import Repeat from "lucide-react-native/icons/repeat";
import Clover from "lucide-react-native/icons/clover";
import Sunrise from "lucide-react-native/icons/sunrise";
import Badge from "lucide-react-native/icons/badge";
import Share2 from "lucide-react-native/icons/share-2";
import MessageSquare from "lucide-react-native/icons/message-square";
import Zap from "lucide-react-native/icons/zap";
import Flame from "lucide-react-native/icons/flame";
import Target from "lucide-react-native/icons/target";
import Settings from "lucide-react-native/icons/settings";
import User from "lucide-react-native/icons/user";
import Store from "lucide-react-native/icons/store";
import Ban from "lucide-react-native/icons/ban";
import Camera from "lucide-react-native/icons/camera";
import Plus from "lucide-react-native/icons/plus";
import ChartColumn from "lucide-react-native/icons/chart-column";
import Megaphone from "lucide-react-native/icons/megaphone";
import Images from "lucide-react-native/icons/images";
import Tag from "lucide-react-native/icons/tag";
import ImagePlus from "lucide-react-native/icons/image-plus";
import Inbox from "lucide-react-native/icons/inbox";
import Svg, { Circle, Path, Rect } from "react-native-svg";

export {
  Plus,
  ChartColumn,
  Megaphone,
  Images,
  Tag,
  ImagePlus,
  Inbox,
  House,
  Gift,
  CalendarPlus,
  Crown,
  UserRound,
  ArrowUpRight,
  Scissors,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Star,
  CalendarDays,
  Sun,
  Sunset,
  Moon,
  Check,
  CircleCheck,
  Ticket,
  TriangleAlert,
  LogIn,
  LogOut,
  Music,
  Sparkles,
  Trophy,
  Users,
  Clock,
  Calendar,
  Trash2,
  MessageCircle,
  Info,
  Pencil,
  AtSign,
  Lock,
  Shield,
  RotateCcw,
  Send,
  Bell,
  QrCode,
  Search,
  Phone,
  Package,
  Award,
  Medal,
  Heart,
  Gem,
  Baby,
  Repeat,
  Clover,
  Sunrise,
  Badge,
  Share2,
  MessageSquare,
  Zap,
  Flame,
  Target,
  Settings,
  User,
  Store,
  Ban,
  Camera,
};

type GlyphProps = { size?: number; color: string };

/** Lucide dropped brand marks; this is the outline the website draws. */
export function Instagram({ size = 24, color }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={2} y={2} width={20} height={20} rx={5} ry={5} />
      <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <Circle cx={17.5} cy={6.5} r={0.6} fill={color} />
    </Svg>
  );
}

const WHATSAPP =
  "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884";

export function WhatsApp({ size = 24, color }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={WHATSAPP} fill={color} />
    </Svg>
  );
}

/** The icon an achievement was given on the website, by its stored name. */
const ACHIEVEMENT_ICONS = {
  trophy: Trophy, award: Award, medal: Medal, crown: Crown, star: Star, heart: Heart, gem: Gem, sparkles: Sparkles,
  baby: Baby, repeat: Repeat, clover: Clover, sunrise: Sunrise, moon: Moon, "calendar-days": CalendarDays, music: Music,
  badge: Badge, "share-2": Share2, "message-square-star": MessageSquare, zap: Zap, flame: Flame, target: Target,
} as const;

export function AchievementIcon({ icon, size = 20, color }: { icon: string; size?: number; color: string }) {
  const Icon = (ACHIEVEMENT_ICONS as Record<string, typeof Trophy>)[icon] ?? Trophy;
  return <Icon size={size} color={color} />;
}
