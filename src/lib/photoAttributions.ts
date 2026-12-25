import rurikojiPhoto from '../assets/photos/rurikoji.jpg'
import yudaPhoto from '../assets/photos/yuda.jpg'
import akiyoshidoPhoto from '../assets/photos/akiyoshido.jpg'
import kitsunePhoto from '../assets/photos/kitsune.jpg'
import motonosumiPhoto from '../assets/photos/motonosumi.jpg'
import senjojikiPhoto from '../assets/photos/senjojiki.jpg'
import karatoPhoto from '../assets/photos/karato.jpg'
import akamaPhoto from '../assets/photos/akama.jpg'

export type PhotoAttribution = {
  spotId: string
  image: string
  author: string
  filePageUrl: string
  license: string
  licenseUrl: string
  changes: string
  requiredCredit?: string
  showFilePageUrl?: boolean
}

const resizingNote = 'Re-encoded; resized where needed; source EXIF metadata removed'

export const photoAttributions: PhotoAttribution[] = [
  { spotId: 'rurikoji', image: rurikojiPhoto, author: 'Saigen Jiro', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Rurikoji_(Yamaguchi),_tou-2.jpg', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', changes: resizingNote },
  { spotId: 'yuda', image: yudaPhoto, author: 'そらみみ (Soramimi)', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Onsen-dori_Street_in_Yuda_Hot_Spring_Area.jpg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', changes: resizingNote },
  { spotId: 'akiyoshido', image: akiyoshidoPhoto, author: 'Photos of Japan', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Akiyoshid%C5%8D_interior_Aug_24_1059am.jpg', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', changes: resizingNote },
  { spotId: 'kitsune', image: kitsunePhoto, author: 'Asturio Cantabrio', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Kitsune_no_Ashi_Ato_ac.jpg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', changes: resizingNote },
  { spotId: 'motonosumi', image: motonosumiPhoto, author: 'yuki5287', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Motonosumi_Shrine,_Nagato%3B_March_2017_(01).jpg', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/', changes: resizingNote },
  { spotId: 'senjojiki', image: senjojikiPhoto, author: '吉田宅浪', filePageUrl: 'https://commons.wikimedia.org/wiki/File:%E9%95%B7%E9%96%80%E5%8D%83%E7%95%B3%E6%95%B7.jpg', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', changes: resizingNote, requiredCredit: '制作著作 吉田宅浪 / 技術 吉田宅浪 / 協力 WIKIMEDIA COMMONS', showFilePageUrl: true },
  { spotId: 'karato', image: karatoPhoto, author: 'bryan... (Flickr: bryansjs)', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Karato_Fish_Market,_Shimonoseki_-_Jun_24,_2023.jpg', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', changes: resizingNote },
  { spotId: 'akamagu', image: akamaPhoto, author: 'そらみみ (Soramimi)', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Akama_Shrine_in_Shimonoseki,_Yamaguchi.JPG', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', changes: resizingNote },
]

export function getPhotoAttribution(spotId: string, image: string) {
  return photoAttributions.find((entry) => entry.spotId === spotId && entry.image === image)
}

export function getDefaultSpotPhoto(spotId: string) {
  return photoAttributions.find((entry) => entry.spotId === spotId)?.image ?? ''
}
