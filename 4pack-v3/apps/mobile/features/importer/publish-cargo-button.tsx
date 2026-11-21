import {useEffect,useRef}from'react';
import{Animated,Easing,View}from'react-native';
import{Action}from'./ui';import{useReducedMotion}from'./motion';
export function PublishCargoButton({onPress}:{onPress:()=>void}){
 const reduced=useReducedMotion(),pulse=useRef(new Animated.Value(0)).current,sweep=useRef(new Animated.Value(0)).current;
 useEffect(()=>{pulse.setValue(0);if(reduced)return;const loop=Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:1400,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),Animated.timing(pulse,{toValue:0,duration:1400,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),Animated.delay(800)]));loop.start();return()=>loop.stop();},[reduced,pulse]);
 const touch=()=>{if(reduced)return;sweep.setValue(0);Animated.timing(sweep,{toValue:1,duration:240,easing:Easing.out(Easing.quad),useNativeDriver:true}).start();};
 return <View style={{alignSelf:'center',width:'100%',maxWidth:460,marginVertical:8}}>
 {!reduced&&<Animated.View pointerEvents="none" style={{position:'absolute',left:-5,right:-5,top:-5,bottom:-5,borderRadius:24,borderWidth:2,borderColor:'#F2F2EF',opacity:pulse.interpolate({inputRange:[0,1],outputRange:[.025,.15]}),transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[1,1.025]})}]}}/>}
 <Action label="Publicar nueva carga" icon="add-circle-outline" onPress={onPress} onTouchStart={touch} surfaceOverlay={!reduced?<Animated.View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:'-25%',width:'25%',backgroundColor:'#777B8A28',opacity:sweep.interpolate({inputRange:[0,.08,.9,1],outputRange:[0,1,1,0]}),transform:[{translateX:sweep.interpolate({inputRange:[0,1],outputRange:[0,650]})},{skewX:'-18deg'}]}}/>:undefined}/>
 </View>;
}
