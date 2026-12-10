import React from 'react';
import {NavigationContainer, DefaultTheme, createNavigationContainerRef} from '@react-navigation/native';
import {useEffect as usePushEffect} from 'react';
import {setupPushDeepLinks} from '../utils/pushDeepLink';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Login from '../screens/auth/login';
import Bienvenida from '../screens/bienvenida';


import SignUp from '../screens/auth/signUp';
import SignUpCliente from '../screens/auth/signUpCliente';
import SignUpTaller from '../screens/auth/signUpTaller';
import ForgetPassword from '../screens/auth/forgotPassword';





import CategoryDetail from '../screens/categoryScreen/CategoryDetail';


import NotificationScreen from '../screens/notification';
import NotificationContainer from '../screens/notification/notificationDesc';
import EditProfile from '../screens/profileScreen/editProfile';
import TallerProfileScreen from '../screens/profileScreen/tallerProfileScreen';
import OrderHistory from '../screens/profileScreen/orderHistory';



import FormTaller from '../screens/FormTaller'
import FormService from '../screens/FormService'

import TalleresContainer from '../screens/Talleres'
import Planscreen from '../screens/profileScreen/planes';

import ReportarPago from '../screens/ReportarPago';

import ServiciosContainer from '../screens/Servicios'

import TallerEditProfileScreen from '../screens/profileScreen/editProfileTaller';
import DocumentosTaller from '../screens/profileScreen/documentosTaller';
import PerfilNegocio from '../screens/profileScreen/perfilNegocio';
import TallerInicio from '../screens/tallerInicio';



import LoaderScreen from '../screens/loaderScreen';


import Settings from '../screens/profileScreen/notificationSetting';
import ChangePasswordScreen from '../screens/changePassword';
import RatingScreen from '../screens/ratingScreen';
import ProductDetailOne from '../screens/productScreen/productDetailOne';

import PlanesContainer from '../screens/PlanesTaller';
import PlanesRegistro from '../screens/PlanesRegistro';
import DrawerScreen from '../drawer';
import TallerDetail from '../screens/tallerDetail';

import VehiclesScreen from '../screens/profileScreen/vehiclesScreen';
import VehicleAddStepper from '../screens/profileScreen/vehiclesScreen/VehicleAddStepper';
import VehicleNotificationsScreen from '../screens/profileScreen/vehiclesScreen/VehicleNotificationsScreen';
import VehicleMaintenanceScreen from '../screens/profileScreen/vehiclesScreen/VehicleMaintenanceScreen';
import SolicitudServicio from '../screens/SolicitudServicio';
import MisSolicitudesScreen from '../screens/misSolicitudes';
import SolicitudesTallerScreen from '../screens/solicitudesTaller';
import TallerInfoScreen from '../screens/tallerInfo';


// import ProductDetailTwo from '../screens/productScreen/productDetailTwo';
// import ProductDetailThree from '../screens/productScreen/productDetailThree';
// import HomeScreenTwo from '../screens/homeScreenTwo';

import RadioSelector from '../screens/perimeter-map';


const Stack = createNativeStackNavigator();

// Fondo claro fijo detrás de todas las pantallas: sin esto, en teléfonos con
// modo oscuro se veía negro durante el cambio de pantalla.
const TEMA_CLARO = {
  ...DefaultTheme,
  dark: false,
  colors: {...DefaultTheme.colors, background: '#F5F6FA', card: '#FFFFFF'},
};
export const navigationRef = createNavigationContainerRef();

export const navigate = (name, params) => {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
};

/** Deja `name` como única pantalla (p. ej. tras cambiar de modo taller/conductor). */
export const reiniciarEn = (name, params) => {
  if (navigationRef.isReady()) {
    navigationRef.reset({index: 0, routes: [{name, params}]});
  }
};

const MyStack = () => {
  usePushEffect(() => setupPushDeepLinks(), []);
  // const [initialScreen, setInitialScreen] = useState();
  
  // const validator = () => {
  //   AsyncStorage.getItem('token').then((value) => {
  //     if (value !== null) {
  //       navigation.navigate('HomeScreenTwo');
  //     }
  //   });
  // }

  // useEffect(() => {
  //   validator()
  // }, [])


  return (
    <NavigationContainer ref={navigationRef} theme={TEMA_CLARO}>
      <Stack.Navigator
        initialRouteName='LoaderScreen'
        screenOptions={{headerShown: false, contentStyle: {backgroundColor: '#F5F6FA'}}}>
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Bienvenida" component={Bienvenida} options={{gestureEnabled: false}} />
        {/* <Stack.Screen name="Login" component={Login} /> */}



        
        <Stack.Screen name="SignUp" component={SignUp} />
        <Stack.Screen name="SignUpCliente" component={SignUpCliente} />
        <Stack.Screen name="SignUpTaller" component={SignUpTaller} />
        <Stack.Screen name="ForgetPassword" component={ForgetPassword} />



        <Stack.Screen name="CategoryDetail" component={CategoryDetail} />
        
        <Stack.Screen name="NotificationScreen" component={NotificationScreen} />
        <Stack.Screen name="NotificationContainer" component={NotificationContainer} />
        <Stack.Screen name="ReportarPago" component={ReportarPago} /> 
        <Stack.Screen name="ServiciosContainer" component={ServiciosContainer} /> 
        <Stack.Screen name="FormTaller" component={FormTaller} />  
        <Stack.Screen name="FormService" component={FormService} />  
        <Stack.Screen name="TalleresContainer" component={TalleresContainer} />  
        <Stack.Screen name="Planscreen" component={Planscreen} />
        <Stack.Screen name="EditProfile" component={EditProfile} />
        <Stack.Screen name="TallerProfileScreen" component={TallerProfileScreen} /> 


        <Stack.Screen name="TallerEditProfileScreen" component={TallerEditProfileScreen} /> 
        <Stack.Screen name="DocumentosTaller" component={DocumentosTaller} />
        <Stack.Screen name="PerfilNegocio" component={PerfilNegocio} />
        <Stack.Screen name="EstadisticasNegocio" component={TallerInicio} />
        <Stack.Screen name="OrderHistory" component={OrderHistory} />



        {/* por validar */}

        <Stack.Screen name="Settings" component={Settings} />
        <Stack.Screen name="ChangePasswordScreen" component={ChangePasswordScreen}/>
        <Stack.Screen name="ProductDetailOne" component={ProductDetailOne} />
        <Stack.Screen name="RatingScreen" component={RatingScreen} />
        <Stack.Screen name="Planes" component={PlanesContainer}/>  
        <Stack.Screen name="PlanesRegistro" component={PlanesRegistro} />
        <Stack.Screen name="LoaderScreen" component={LoaderScreen} />


        <Stack.Screen name="DrawerScreen" component={DrawerScreen} />



        <Stack.Screen name="TallerDetail" component={TallerDetail} />



        {/* Nuevas rutas, nueva version */}
        <Stack.Screen name="VehiclesScreen" component={VehiclesScreen} />
        <Stack.Screen name="VehicleAddStepper" component={VehicleAddStepper} />
        <Stack.Screen name="VehicleNotificationsScreen" component={VehicleNotificationsScreen} />
        <Stack.Screen name="VehicleMaintenanceScreen" component={VehicleMaintenanceScreen} />
        <Stack.Screen name="SolicitudServicio" component={SolicitudServicio} />
        <Stack.Screen name="MisSolicitudes" component={MisSolicitudesScreen} />
        <Stack.Screen name="SolicitudesTaller" component={SolicitudesTallerScreen} />
        <Stack.Screen name="TallerInfoScreen" component={TallerInfoScreen} />

        <Stack.Screen name="RadioSelector" component={RadioSelector} />

        {/* <Stack.Screen name="HomeScreenTwo" component={HomeScreenTwo} />
        <Stack.Screen name="ProductDetailThree" component={ProductDetailThree} />
        <Stack.Screen name="ProductDetailTwo" component={ProductDetailTwo} /> */}

      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default MyStack;
